# K-Drama List API

## Database setup

Configure the PostgreSQL connection variables in the API environment, then run:

```sh
npm run migrate
```

The migration adds the user role column and creates the series, user-series, and
watched-episode tables. It is safe to run again.

To grant administrator access, first register the account normally, then run this
statement in PostgreSQL with that account's email:

```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
```

Registration and profile updates cannot assign or change a user's role.
