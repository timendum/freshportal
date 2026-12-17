BUILD_DIR := "build"

default: help

# list available recipes
help:
  @just --list --unsorted

# bundle the app into build/
build:
  @echo "==> build"
  npm run build

# dev server (hot reload). Supports extra args
dev *ARGS:
  @echo "==> dev server"
  npm run dev -- {{ARGS}}

# serve the production build
preview *ARGS:
  @echo "==> preview"
  npm run preview -- {{ARGS}}

# type-check all TypeScript sources
tc:
  @echo "==> typecheck"
  npx tsc -b

# format sources
fmt:
  @echo "==> format"
  npm run fmt

# verify formatting without writing changes
fmt-check:
  @echo "==> format check"
  npm run fmt:check

# lint sources
lint *ARGS:
  @echo "==> lint"
  npm run lint -- {{ARGS}}

# run all quality gates: typecheck + format check + lint
checks: tc fmt-check lint
ci: checks

# removes build outputs
clean:
  @echo "==> clean"
  rm -rf {{BUILD_DIR}}
