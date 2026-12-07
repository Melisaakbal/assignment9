#!/usr/bin/env bash
# README Section 7 kanıtlarını üretir.
# Kullanım (repo kökünden, sunucu açıkken ve `npm run seed` sonrası):
#   bash scripts/curl-evidence.sh > evidence.md
# Not: evidence.md dosyası commit'lenmez, içeriği README'ye taşınır.

API="${API:-http://localhost:3000}"
cd "$(dirname "$0")/../server" || exit 1

# Değerler server/.env'den okunur (ekrana basılmaz)
envval() { node --env-file=.env -e "process.stdout.write(process.env.$1 || '')"; }
SEED_PASSWORD="$(envval SEED_PASSWORD)"
MONGODB_URI="$(envval MONGODB_URI)"
export SEED_PASSWORD MONGODB_URI

# stdin'deki JSON'dan bir alan okur: json '.token'
json() { node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const o=JSON.parse(d);const v=(o$1);process.stdout.write(typeof v==='string'?v:JSON.stringify(v))})"; }

# Komutu ekrana (değişkenler açılmadan) yazar, sonra çalıştırır
show() {
  echo
  echo "### $1"
  echo
  echo '```text'
  echo "\$ $2"
  eval "$2"
  echo
  echo '```'
}

login_token() {
  curl -s -X POST "$API/api/auth/login" -H "Content-Type: application/json" \
    -d "{\"email\":\"$1\",\"password\":\"$SEED_PASSWORD\"}" | json '.token'
}

ALICE_TOKEN="$(login_token alice@example.com)"
BOB_TOKEN="$(login_token bob@example.com)"
ADMIN_TOKEN="$(login_token admin@example.com)"
if [ -z "$ALICE_TOKEN" ] || [ -z "$BOB_TOKEN" ] || [ -z "$ADMIN_TOKEN" ]; then
  echo "Login failed: is the server running and was 'npm run seed' executed?" >&2
  exit 1
fi
ALICE_ID="$(curl -s "$API/api/me" -H "Authorization: Bearer $ALICE_TOKEN" | json '.id')"
BOB_ID="$(curl -s "$API/api/me" -H "Authorization: Bearer $BOB_TOKEN" | json '.id')"
BOB_BOOK_ID="$(curl -s "$API/api/books?limit=1" -H "Authorization: Bearer $BOB_TOKEN" | json '[0].id')"
AUTHORS_JSON="$(curl -s "$API/api/authors" -H "Authorization: Bearer $ALICE_TOKEN")"
AUTHOR_ID="$(echo "$AUTHORS_JSON" | json '[0].id')"
NEW_EMAIL="newuser$(date +%s)@example.com"
ROLE_EMAIL="sneaky$(date +%s)@example.com"
export ALICE_TOKEN BOB_TOKEN ADMIN_TOKEN

# Kurcalanmış token: payload'daki role "admin" yapılır, imza aynen bırakılır
TAMPERED_TOKEN="$(node -e '
const [h, p, s] = process.env.ALICE_TOKEN.split(".");
const payload = JSON.parse(Buffer.from(p, "base64url").toString());
payload.role = "admin";
const newP = Buffer.from(JSON.stringify(payload)).toString("base64url");
process.stdout.write([h, newP, s].join("."));
')"

# Süresi dolmuş token: gerçek secret ile, exp geçmişte olacak şekilde imzalanır
EXPIRED_TOKEN="$(ALICE_ID="$ALICE_ID" node --env-file=.env -e '
import("jsonwebtoken").then(({ default: jwt }) => {
  const now = Math.floor(Date.now() / 1000);
  process.stdout.write(jwt.sign(
    { sub: process.env.ALICE_ID, role: "user", iat: now - 7200, exp: now - 3600 },
    process.env.JWT_SECRET,
    { algorithm: "HS256" }
  ));
});
')"

echo "## Testing Evidence (\`curl --include\`)"
echo
echo "Tokens were obtained by logging in as the seeded users; long tokens are shown as variables (\`\$ALICE_TOKEN\`, ...)."

show "1. Register (201, no hash in the response)" \
  'curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"$NEW_EMAIL\",\"password\":\"Password123\"}"'

show "2. Register with an extra \"role\": \"admin\" field (201, still a normal user)" \
  'curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"$ROLE_EMAIL\",\"password\":\"Password123\",\"role\":\"admin\"}"'

show "3. Duplicate email (409)" \
  'curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"alice@example.com\",\"password\":\"Password123\"}"'

show "4. Invalid email (400)" \
  'curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"not-an-email\",\"password\":\"Password123\"}"'

show "5. Too-short password (400)" \
  'curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"short@example.com\",\"password\":\"abc\"}"'

show "6. Login (200)" \
  'curl --include -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"alice@example.com\",\"password\":\"$SEED_PASSWORD\"}"'

show "7. Login with a wrong password (401)" \
  'curl --include -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"alice@example.com\",\"password\":\"WrongPassword1\"}"'

show "8. Login with an unknown email (401, identical to the wrong-password response)" \
  'curl --include -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"nobody@example.com\",\"password\":\"WrongPassword1\"}"'

show "9. GET /api/me with a token (200)" \
  'curl --include "$API/api/me" -H "Authorization: Bearer $ALICE_TOKEN"'

show "10. GET /api/me without a token (401)" \
  'curl --include "$API/api/me"'

show "11. Tampered token: role changed to admin in the payload, signature unchanged (401)" \
  'curl --include "$API/api/me" -H "Authorization: Bearer $TAMPERED_TOKEN"'

show "12. Expired token: signed with the real secret but exp one hour in the past (401)" \
  'curl --include "$API/api/me" -H "Authorization: Bearer $EXPIRED_TOKEN"'

show "13. Alice requests a book owned by Bob (404)" \
  'curl --include "$API/api/books/$BOB_BOOK_ID" -H "Authorization: Bearer $ALICE_TOKEN"'

show "14. Alice creates a book with \"owner\": Bob's id in the body (201, owner is Alice)" \
  'curl --include -X POST "$API/api/books" -H "Authorization: Bearer $ALICE_TOKEN" -H "Content-Type: application/json" -d "{\"title\":\"Owner Test Book\",\"author\":\"$AUTHOR_ID\",\"year\":2020,\"owner\":\"$BOB_ID\"}"'
echo "Alice's id: \`$ALICE_ID\`, Bob's id: \`$BOB_ID\`."

show "15. A normal user deletes an author (403)" \
  'curl --include -X DELETE "$API/api/authors/$AUTHOR_ID" -H "Authorization: Bearer $ALICE_TOKEN"'

show "16. The administrator deletes the same author (409, the author still has books)" \
  'curl --include -X DELETE "$API/api/authors/$AUTHOR_ID" -H "Authorization: Bearer $ADMIN_TOKEN"'

TEMP_AUTHOR_ID="$(curl -s -X POST "$API/api/authors" -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" -d '{"name":"Temporary Author"}' | json '.id')"
show "17. The administrator deletes an author without books (204)" \
  'curl --include -X DELETE "$API/api/authors/$TEMP_AUTHOR_ID" -H "Authorization: Bearer $ADMIN_TOKEN"'

show "18. GET /api/stats as Alice" \
  'curl --include "$API/api/stats" -H "Authorization: Bearer $ALICE_TOKEN"'

show "19. GET /api/stats as Bob (different result)" \
  'curl --include "$API/api/stats" -H "Authorization: Bearer $BOB_TOKEN"'

echo
echo "## Experiment Data"
echo
echo "### Login timing (seconds, 5 runs each)"
echo
echo '```text'
for i in 1 2 3 4 5; do
  W=$(curl -s -o /dev/null -w "%{time_total}" -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d '{"email":"alice@example.com","password":"WrongPassword1"}')
  U=$(curl -s -o /dev/null -w "%{time_total}" -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d '{"email":"nobody@example.com","password":"WrongPassword1"}')
  echo "run $i  wrong password: ${W}s   unknown email: ${U}s"
done
echo '```'

echo
echo "### bcrypt cost 10 vs 14 (this computer)"
echo
echo '```text'
node -e '
import("bcrypt").then(async ({ default: bcrypt }) => {
  for (const cost of [10, 12, 14]) {
    const t = performance.now();
    await bcrypt.hash("Password123", cost);
    console.log(`cost ${cost}: ${(performance.now() - t).toFixed(0)} ms`);
  }
});
'
echo '```'

echo
echo "### jwt.decode on the tampered token (no signature check)"
echo
echo '```text'
TAMPERED_TOKEN="$TAMPERED_TOKEN" node -e '
import("jsonwebtoken").then(({ default: jwt }) => {
  console.log(jwt.decode(process.env.TAMPERED_TOKEN));
});
'
echo '```'

echo
echo "## mongosh output"
if command -v mongosh >/dev/null 2>&1; then
  for q in "db.users.findOne()" "db.books.findOne()"; do
    echo
    echo "### \`$q\`"
    echo
    echo '```javascript'
    echo "> $q"
    mongosh "$MONGODB_URI" --quiet --eval "$q"
    echo '```'
  done
else
  echo
  echo "mongosh is not installed on this computer."
fi
