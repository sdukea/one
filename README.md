# Deja

**Run it once. Reuse the answer everywhere.**

Developers and build servers keep running the same tests on the same code. Deja remembers the result of a command and gives it back when nothing that matters has changed, on your computer or a teammate's.

```console
$ deja go test ./...
ok      example.com/shop    41.8s

$ deja go test ./...
ok      example.com/shop    41.8s
deja: already seen, nothing ran
```

> **Status: just started.** Nothing works yet. The example shows what it's meant to do, and the list below shows what actually exists.

## Progress

- [ ] Run a command and pass on its exact exit code
- [ ] Give each piece of work a name, from its command, files, settings and tool versions
- [ ] Save results so that a crash never leaves half of one
- [ ] Skip work that's already done
- [ ] Share results through a server
- [ ] Keep working when the server is slow or down
- [ ] Let one computer do the work while the others wait
- [ ] Recover when that computer crashes, and refuse its result if it comes back late
- [ ] Measure it on a large open source project

## How it will work

```mermaid
flowchart LR
    A[Command] --> B[Name the work]
    B --> C{Seen before?}
    C -- yes --> D[Return the saved result]
    C -- no --> E[Run it]
    E --> F[Save the result]
    F --> D
```

## What it must never get wrong

1. **No wrong answers.** Running again is only slow. Saying "passed" about code that was never tested is dangerous, so when in doubt, Deja runs the command.
2. **Never worse than not having it.** If the cache is broken or unreachable, the command runs normally.
3. **No half-saved results.** A reader sees a whole result or none.

The reasoning, limits and trade-offs are in [docs/DESIGN.md](docs/DESIGN.md).

## What already exists

Bazel, Buck2, Nx and Turborepo solve this at a much larger scale. Deja is a small version built from scratch to work with commands a project already has, and to understand the distributed systems underneath.
