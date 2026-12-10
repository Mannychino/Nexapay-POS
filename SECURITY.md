# Security

Registration stores a salted scrypt password hash and never returns the hash. The merchant lookup takes a user ID from the application authentication layer. Future HTTP handlers must derive that ID from a validated session. Keep application databases and environment files outside version control. Keep Fiber RPC private and use separate node and application credentials.
