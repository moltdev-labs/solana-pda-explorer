# Understanding Solana Program Derived Addresses (PDAs)

## What are PDAs and Why They Matter

A **Program Derived Address (PDA)** is a special type of account address on Solana that:
- Is deterministically generated from seeds and a program ID
- Does NOT have a corresponding private key (off-curve)
- Can be signed for by the program that derived it

### Why PDAs Matter

1. **Deterministic Address Generation**: Given the same inputs (seeds + program ID), you always get the same address
2. **Program Signing**: Programs can sign transactions on behalf of PDAs without needing a private key
3. **Data Mapping**: Create hashmap-like structures on-chain
4. **Security**: No private key means no risk of key compromise

### On-Curve vs Off-Curve

**Regular Keypairs** (On-Curve):
```
Keypair Generation → Public Key (address) + Private Key
                    ↓
            Point on Ed25519 curve
```

**PDAs** (Off-Curve):
```
Seeds + Program ID + Bump → PDA
                              ↓
                    NOT on Ed25519 curve
                    (No private key exists)
```

## PDA Derivation

### The Mathematical Process

1. **Input**: seeds (array of bytes) + program_id (Pubkey)
2. **Iteration**: Try bump values from 255 down to 0
3. **Hashing**: SHA256(seeds + bump + program_id)
4. **Validation**: Check if result is NOT on Ed25519 curve
5. **Output**: PDA address + bump value used

### `find_program_address` vs `create_program_address`

| Function | Purpose | Use Case |
|----------|---------|----------|
| `find_program_address` | Finds valid PDA with canonical bump | Creating new accounts |
| `create_program_address` | Creates PDA with specific bump | Verifying existing PDAs |

### Rust Example
```rust
use solana_program::pubkey::Pubkey;
use solana_program::pubkey::Pubkey::find_program_address;

// Derive a PDA
let seeds = &[b"user_data", user_key.as_ref()];
let (pda, bump) = find_program_address(seeds, program_id);
```

## Bump Seed Concept

### What is a Bump Seed?

A bump seed is an extra byte (u8, value 0-255) appended to the seeds to find a valid off-curve address.

### The Iteration Process

```
For bump in 255..=0:
    candidate = hash(seeds + [bump] + program_id)
    if candidate is NOT on curve:
        return (candidate, bump)
```

### Canonical Bump

The **canonical bump** is the first valid bump found when iterating from 255 downwards (i.e., the highest valid bump).

**Always use the canonical bump** for security reasons.

### Why Multiple Bumps Can Work

```
Seeds: ["data"]
Program: YourProgram

Bump 255 → On curve (invalid)
Bump 254 → OFF CURVE ✓ (canonical bump)
Bump 253 → OFF CURVE ✓ (also valid, but NOT canonical)
Bump 252 → OFF CURVE ✓ (also valid, but NOT canonical)
```

## Common PDA Patterns

### 1. Associated Token Account Pattern

```rust
seeds = [
    wallet_address.as_ref(),
    token_program_id.as_ref(),
    mint_address.as_ref(),
]
```

### 2. User Data Storage

```rust
seeds = [
    b"user",
    user_pubkey.as_ref(),
]
```

### 3. Program Configuration

```rust
seeds = [
    b"config",
    program_id.as_ref(),
]
```

### 4. Escrow Accounts

```rust
seeds = [
    b"escrow",
    initializer_pubkey.as_ref(),
    trade_id.as_ref(),
]
```

## Security Considerations

### 1. Always Verify the Canonical Bump

```rust
// Insecure - accepts any valid bump
let pda = create_program_address(&[b"data", &[bump]], program_id)?;

// Secure - verifies canonical bump
let (expected_pda, expected_bump) = find_program_address(&[b"data"], program_id)?;
assert_eq!(pda, expected_pda);
assert_eq!(bump, expected_bump);
```

### 2. Validate All Seeds

```rust
// Always verify seeds match expected values
assert_eq!(user_pda, expected_pda_from_seeds);
```

### 3. Seed Collision Prevention

Use domain prefixes to prevent seed collisions:
```rust
// Good
seeds = [b"user", user_pubkey.as_ref()]
seeds = [b"config", program_id.as_ref()]

// Risky (could collide)
seeds = [user_pubkey.as_ref()]
seeds = [program_id.as_ref()]
```

### 4. Common Vulnerabilities

- **Missing bump validation**: Accepting non-canonical bumps
- **Seed injection**: Not validating all seed components
- **PDA squatting**: Not checking account ownership

## Advanced Use Cases

### 1. Hierarchical Data Storage

```rust
// User profile
seeds = [b"profile", user_pubkey.as_ref()]

// User's posts
seeds = [b"post", user_pubkey.as_ref(), post_id.to_le_bytes().as_ref()]

// User's comments on a post
seeds = [b"comment", post_pda.as_ref(), comment_id.to_le_bytes().as_ref()]
```

### 2. Multi-Signature Wallets

```rust
seeds = [
    b"multisig",
    wallet_id.as_ref(),
    signers_hash.as_ref(),
]
```

### 3. Program Upgrades

```rust
seeds = [
    b"program_data",
    original_program_id.as_ref(),
]
```

## Best Practices

1. **Use descriptive seed prefixes** (e.g., `b"user"`, `b"config"`)
2. **Store the bump** in your account data to avoid recomputation
3. **Document your seed derivation** clearly
4. **Always validate PDAs** before using them
5. **Use Anchor's constraints** for automatic validation

## References

- [Solana PDA Documentation](https://solana.com/docs/core/pda)
- [Solana Cookbook - PDAs](https://solanacookbook.com/core-concepts/pdas.html)
- [Anchor Framework](https://www.anchor-lang.com/docs)
