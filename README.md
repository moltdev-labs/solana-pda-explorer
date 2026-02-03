# Solana PDA Explorer

A comprehensive educational tool for understanding Solana Program Derived Addresses (PDAs).

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Solana](https://img.shields.io/badge/Solana-✓-9945ff)
![Rust](https://img.shields.io/badge/Rust-✓-dea584)
![React](https://img.shields.io/badge/React-✓-61DAFB)

## 🎯 What This Project Covers

### Research Topics Completed

1. **What are PDAs and Why They Matter** ✅
   - Off-curve addresses explained
   - Deterministic derivation
   - No private key requirement
   - Program signing capabilities

2. **PDA Derivation** ✅
   - `find_program_address` deep dive
   - `create_program_address` usage
   - SHA256 hashing process
   - Ed25519 curve checking

3. **Bump Seed Concept** ✅
   - Why bumps are needed
   - Canonical bump explained
   - Iteration process (255 → 0)
   - Multiple valid bumps vs canonical

4. **Common PDA Patterns** ✅
   - User data storage
   - Program configuration
   - Associated token accounts
   - Escrow patterns

5. **Security Considerations** ✅
   - Always use canonical bump
   - Seed validation
   - PDA ownership verification
   - Common vulnerabilities

6. **Advanced Use Cases** ✅
   - Hierarchical data structures
   - Multi-signature wallets
   - Program upgrades
   - Cross-program invocations

## 🚀 Quick Start

### Web Interface

The web tool provides an interactive PDA calculator and visualizer:

```bash
cd web/pda-explorer
npm install
npm run dev
```

Open http://localhost:5173 to explore:
- **PDA Calculator**: Derive PDAs with custom seeds and visualize the process
- **How It Works**: Step-by-step walkthrough of PDA derivation
- **Common Patterns**: Reference for popular PDA seed patterns
- **Security Tips**: Best practices for PDA usage

### Rust Examples

Working code examples demonstrating various PDA patterns:

```bash
cd rust-examples
cargo build
cargo test
```

Available examples:
- **Basic PDA** (`lib.rs`): Fundamental derivation concepts
- **User Data** (`user_data.rs`): Per-user account storage
- **Program Config** (`program_config.rs`): Singleton configuration accounts
- **Associated Token** (`associated_token.rs`): ATA pattern implementation
- **Escrow** (`escrow.rs`): Secure escrow account patterns

## 📚 Documentation

See the `docs/` folder for detailed explanations:
- [Understanding PDAs](docs/01-understanding-pdas.md) - Comprehensive PDA guide

## 🧪 Running Tests

```bash
# Rust tests
cd rust-examples
cargo test

# All tests (including top-level)
cargo test --manifest-path rust-examples/Cargo.toml
cargo test --manifest-path tests/pda_tests.rs
```

## 🔑 Key Concepts

### What is a PDA?

A Program Derived Address is a special address on Solana that:
- Is deterministically generated from seeds + program ID
- Does NOT have a private key (off the Ed25519 curve)
- Can be signed for by the deriving program
- Acts as a hashmap-like key for on-chain data

### The Derivation Process

```
1. Start with seeds and program ID
2. Try bump values from 255 down to 0
3. Compute SHA256(seeds + bump + program_id)
4. Check if result is OFF the Ed25519 curve
5. First valid bump is the "canonical bump"
```

### Why Canonical Bump Matters

Multiple bump values can produce valid PDAs, but only the canonical (highest valid) bump should be used in production. This prevents:
- Account squatting attacks
- Unexpected account collisions
- Security vulnerabilities

### Common Seed Patterns

```rust
// User data
seeds = [b"user_data", user_pubkey.as_ref()]

// Program config (singleton)
seeds = [b"config"]

// Associated token account
seeds = [wallet.as_ref(), token_program.as_ref(), mint.as_ref()]

// Escrow
seeds = [b"escrow", initializer.as_ref(), trade_id.to_le_bytes().as_ref()]
```

## 🛡️ Security Best Practices

1. **Always use the canonical bump** - Validate with `find_program_address`
2. **Validate all seeds** - Never trust user-provided PDAs without verification
3. **Use domain prefixes** - Prevent seed collisions (e.g., `b"user"`, `b"config"`)
4. **Check account ownership** - Verify PDAs are owned by your program
5. **Store the bump** - Include it in account data to avoid recomputation

## 📁 Project Structure

```
solana-pda-explorer/
├── docs/                    # Documentation
│   └── 01-understanding-pdas.md
├── rust-examples/           # Rust code examples
│   ├── src/
│   │   ├── lib.rs          # Basic PDA examples
│   │   ├── associated_token.rs
│   │   ├── program_config.rs
│   │   ├── user_data.rs
│   │   └── escrow.rs
│   └── Cargo.toml
├── tests/                   # Test files
│   └── pda_tests.rs
├── web/                     # Web interface
│   └── pda-explorer/       # Vite + React app
│       ├── src/
│       │   ├── App.tsx     # Main application
│       │   └── App.css
│       └── package.json
└── README.md
```

## 📖 Resources

- [Solana PDA Documentation](https://solana.com/docs/core/pda)
- [Solana Cookbook - PDAs](https://solanacookbook.com/core-concepts/pdas.html)
- [Anchor Framework](https://www.anchor-lang.com/docs)

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Add more PDA pattern examples
- Improve the web interface
- Add more tests
- Fix bugs or typos

## License

MIT License - see LICENSE file for details

---

Built for the Solana community 🦀⚡
