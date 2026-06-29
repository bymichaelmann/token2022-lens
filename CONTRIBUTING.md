# Contributing to token2022-lens

Thank you for considering contributing! This is a community-maintained
open-source project.

## Getting Started

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/your-username/token2022-lens.git
   cd token2022-lens
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Build and test:
   ```bash
   npm run build
   npm test
   ```

## Development Guidelines

### Code Style

- TypeScript strict mode is enabled — write type-safe code
- Use ES2020 features (optional chaining, nullish coalescing, BigInt)
- Prefer `const` over `let` where possible
- Use descriptive variable names

### Testing

- All tests must be **hermetic** — no network calls
- Use fixture data from `fixtures/` for test inputs
- Run `npm test` before submitting a PR
- Add tests for new functionality

### Adding a New Extension Decoder

1. Create a new file in `src/lib/extensions/<name>.ts`
2. Export a `decode<Name>` function that accepts `tlvData: Buffer`
3. Add the TypeScript interface in `src/lib/types.ts`
4. Wire it up in `src/lib/inspectMint.ts` or `src/lib/inspectAccount.ts`
5. Export from `src/lib/index.ts`
6. Add a fixture file in `fixtures/`
7. Write unit tests in `src/__tests__/unit/`

### Git Workflow

1. Create a feature branch: `git checkout -b feat/my-feature`
2. Commit with clear messages
3. Push and open a Pull Request
4. Ensure CI passes (build + test)

## Pull Request Checklist

- [ ] Code compiles with `npx tsc --noEmit` (0 errors)
- [ ] All tests pass with `npm test` (all green)
- [ ] No network calls in tests
- [ ] New extension decoders have fixtures and tests
- [ ] README is updated if public API changes

## Code of Conduct

Be respectful and constructive. This is a welcoming community for everyone.
