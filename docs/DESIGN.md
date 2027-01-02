# Design

Status: a plan. It will change as the code is written.

## Who it's for

Teams whose checks take minutes and run many times a day. If your tests finish in a few seconds, Deja isn't worth adding.

## The parts

| Part | Job | Without it |
|---|---|---|
| Key | One fingerprint for the command, input files, settings, tool versions and platform | No way to tell whether anything changed |
| File store | Keeps each file under the SHA-256 of its contents | Damage goes unnoticed |
| Results | Connects a key to an exit code, output and files | Nothing to reuse |
| Server | Shares results between computers | Everyone repeats everyone else's work |
| Leases | Let one computer do a piece of work, for a limited time | People who start together all do the same work |

## Rules

- Files are stored first and the result last, so a result never points to something missing.
- Every file is checked against its fingerprint when it's read. A mismatch counts as not found.
- Only successful results are saved. Failures are often bad luck and deserve another try.
- Inputs are fingerprinted again after the command finishes. If they changed, the result isn't saved.
- Each lease has a number that only goes up. The server refuses a result with an old number.

## What it can't promise

- **That a command runs exactly once.** A frozen computer looks the same as a dead one, so two may do the same work. Deja promises that only one result is accepted.
- **That a command told the truth about its inputs.** If a test secretly reads a database or the network, a saved result can be wrong.

## Security

Everyone believes what's in a shared cache, so writing to it needs a token. Ideally only the build server writes, and everyone else reads. Fingerprints catch accidents, not someone who uploads a convincing lie.

## Later

Copies on several servers, surviving the loss of the main one, and running work on other machines.
