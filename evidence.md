## Testing Evidence (`curl --include`)

Tokens were obtained by logging in as the seeded users; long tokens are shown as variables (`$ALICE_TOKEN`, ...).

### 1. Register (201, no hash in the response)

```text
$ curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"$NEW_EMAIL\",\"password\":\"Password123\"}"
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/me
Content-Type: application/json; charset=utf-8
Content-Length: 165
ETag: W/"a5-TlYTE218K0zIssWbY7PvjqNfQpk"
Date: Mon, 07 Dec 2026 17:44:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"newuser1796665445@example.com","role":"user","createdAt":"2026-12-07T17:44:06.410Z","updatedAt":"2026-12-07T17:44:06.410Z","id":"6b16f066a71d84a37817d78b"}
```

### 2. Register with an extra "role": "admin" field (201, still a normal user)

```text
$ curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"$ROLE_EMAIL\",\"password\":\"Password123\",\"role\":\"admin\"}"
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/me
Content-Type: application/json; charset=utf-8
Content-Length: 164
ETag: W/"a4-XhO8plA9Y7hW819VRph0m285GUE"
Date: Mon, 07 Dec 2026 17:44:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"sneaky1796665445@example.com","role":"user","createdAt":"2026-12-07T17:44:06.814Z","updatedAt":"2026-12-07T17:44:06.814Z","id":"6b16f066a71d84a37817d78c"}
```

### 3. Duplicate email (409)

```text
$ curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"alice@example.com\",\"password\":\"Password123\"}"
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 39
ETag: W/"27-Nu42EHCma67NuR3q8UmQ1ieWUJ4"
Date: Mon, 07 Dec 2026 17:44:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Email is already registered"}
```

### 4. Invalid email (400)

```text
$ curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"not-an-email\",\"password\":\"Password123\"}"
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 79
ETag: W/"4f-EU9JrNz6B68K6IJU7+m7TtYIBuI"
Date: Mon, 07 Dec 2026 17:44:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Email must be a valid email address"]}
```

### 5. Too-short password (400)

```text
$ curl --include -X POST "$API/api/auth/register" -H "Content-Type: application/json" -d "{\"email\":\"short@example.com\",\"password\":\"abc\"}"
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 50
ETag: W/"32-yKPTcGY2No8Bdpwo3cggLrytjXk"
Date: Mon, 07 Dec 2026 17:44:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Password must be at least 8 characters"}
```

### 6. Login (200)

```text
$ curl --include -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"alice@example.com\",\"password\":\"$SEED_PASSWORD\"}"
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 364
ETag: W/"16c-pTtH+wQUqFDQSWgXzhGUKxOrcQ8"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE2ZjA0MmQ3YmViNGU1N2RmMDJiYzciLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY2NTQ0OCwiZXhwIjoxNzk2NjY5MDQ4fQ.Lq0ZJh-jmAye1u2KBGbKdkYIYeD3ssZXbbAJ3ou1C-g","user":{"email":"alice@example.com","role":"user","createdAt":"2026-12-07T17:43:30.183Z","updatedAt":"2026-12-07T17:43:30.183Z","id":"6b16f042d7beb4e57df02bc7"}}
```

### 7. Login with a wrong password (401)

```text
$ curl --include -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"alice@example.com\",\"password\":\"WrongPassword1\"}"
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### 8. Login with an unknown email (401, identical to the wrong-password response)

```text
$ curl --include -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"nobody@example.com\",\"password\":\"WrongPassword1\"}"
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### 9. GET /api/me with a token (200)

```text
$ curl --include "$API/api/me" -H "Authorization: Bearer $ALICE_TOKEN"
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 153
ETag: W/"99-bN5ZwZsEYPuOvsFtOWyYAD7bEzo"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"alice@example.com","role":"user","createdAt":"2026-12-07T17:43:30.183Z","updatedAt":"2026-12-07T17:43:30.183Z","id":"6b16f042d7beb4e57df02bc7"}
```

### 10. GET /api/me without a token (401)

```text
$ curl --include "$API/api/me"
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 11. Tampered token: role changed to admin in the payload, signature unchanged (401)

```text
$ curl --include "$API/api/me" -H "Authorization: Bearer $TAMPERED_TOKEN"
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 12. Expired token: signed with the real secret but exp one hour in the past (401)

```text
$ curl --include "$API/api/me" -H "Authorization: Bearer $EXPIRED_TOKEN"
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 13. Alice requests a book owned by Bob (404)

```text
$ curl --include "$API/api/books/$BOB_BOOK_ID" -H "Authorization: Bearer $ALICE_TOKEN"
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 14. Alice creates a book with "owner": Bob's id in the body (201, owner is Alice)

```text
$ curl --include -X POST "$API/api/books" -H "Authorization: Bearer $ALICE_TOKEN" -H "Content-Type: application/json" -d "{\"title\":\"Owner Test Book\",\"author\":\"$AUTHOR_ID\",\"year\":2020,\"owner\":\"$BOB_ID\"}"
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/books/6b16f068a71d84a37817d78f
Content-Type: application/json; charset=utf-8
Content-Length: 300
ETag: W/"12c-p1d0zucZ2YzDMtu9HL1CFJxiWX0"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Owner Test Book","author":{"name":"Carl Sagan","id":"6b16f042d7beb4e57df02bcb"},"year":2020,"genre":"other","read":false,"rating":null,"tags":[],"owner":"6b16f042d7beb4e57df02bc7","createdAt":"2026-12-07T17:44:08.969Z","updatedAt":"2026-12-07T17:44:08.969Z","id":"6b16f068a71d84a37817d78f"}
```
Alice's id: `6b16f042d7beb4e57df02bc7`, Bob's id: `6b16f042d7beb4e57df02bc8`.

### 15. A normal user deletes an author (403)

```text
$ curl --include -X DELETE "$API/api/authors/$AUTHOR_ID" -H "Authorization: Bearer $ALICE_TOKEN"
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 61
ETag: W/"3d-dDbf/B1Eo7LPZXyXNfiJvG4gFOA"
Date: Mon, 07 Dec 2026 17:44:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"You do not have permission to perform this action"}
```

### 16. The administrator deletes the same author (409, the author still has books)

```text
$ curl --include -X DELETE "$API/api/authors/$AUTHOR_ID" -H "Authorization: Bearer $ADMIN_TOKEN"
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 52
ETag: W/"34-wFkiFMxrDyZaGPNz+JYMpMzqPLQ"
Date: Mon, 07 Dec 2026 17:44:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete author who still has books"}
```

### 17. The administrator deletes an author without books (204)

```text
$ curl --include -X DELETE "$API/api/authors/$TEMP_AUTHOR_ID" -H "Authorization: Bearer $ADMIN_TOKEN"
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Date: Mon, 07 Dec 2026 17:44:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5


```

### 18. GET /api/stats as Alice

```text
$ curl --include "$API/api/stats" -H "Authorization: Bearer $ALICE_TOKEN"
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 122
ETag: W/"7a-ZPlQvbwSHzyZ2l5gXg1QwkvkxGg"
Date: Mon, 07 Dec 2026 17:44:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":5,"read":3,"unread":2,"averageRating":4.67,"byGenre":{"other":1,"science":1,"fantasy":1,"fiction":1,"history":1}}
```

### 19. GET /api/stats as Bob (different result)

```text
$ curl --include "$API/api/stats" -H "Authorization: Bearer $BOB_TOKEN"
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 113
ETag: W/"71-sSSCApFK4y0u1MsQcXH4Y2ty/ls"
Date: Mon, 07 Dec 2026 17:44:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":4,"read":1,"unread":3,"averageRating":3,"byGenre":{"fantasy":1,"non-fiction":1,"fiction":1,"science":1}}
```

## Experiment Data

### Login timing (seconds, 5 runs each)

```text
run 1  wrong password: 0.390419s   unknown email: 0.391403s
run 2  wrong password: 0.392329s   unknown email: 0.389649s
run 3  wrong password: 0.390281s   unknown email: 0.393343s
run 4  wrong password: 0.391821s   unknown email: 0.392525s
run 5  wrong password: 0.391551s   unknown email: 0.391327s
```

### bcrypt cost 10 vs 14 (this computer)

```text
cost 10: 99 ms
cost 12: 389 ms
cost 14: 1553 ms
```

### jwt.decode on the tampered token (no signature check)

```text
{
  sub: '6b16f042d7beb4e57df02bc7',
  role: 'admin',
  iat: 1796665444,
  exp: 1796669044
}
```

## mongosh output

mongosh is not installed on this computer.
