# Exwave deploy

A GitHub Actions workflow that deploys [Exwave Functions](https://www.exwave.net/docs/functions/) each time you push.

**This repository is not ready to use: there is no `v1` yet.**

## Set it up

In your repository, run:

```sh
exwave functions ci setup
```

The command saves a rule in Exwave ("this repository and this branch can deploy the functions of this game") and writes a workflow file. Commit the file and push.

The workflow file calls the workflow of this repository:

```yaml
jobs:
  deploy:
    uses: exwave-nexus/deploy/.github/workflows/functions.yml@v1
    with:
      game: 6f1c2a10-0000-4000-8000-000000000000
      functions: apps/backend/functions
      directory: apps/backend
      install: bun install --frozen-lockfile
```

It also needs these permissions:

```yaml
permissions:
  contents: read
  id-token: write
```

## Inputs

| Input | Meaning | If it is missing |
| --- | --- | --- |
| `game` | The game's ID | Required |
| `functions` | The functions folder, from the top of the repository | `functions` |
| `directory` | The folder where the commands run | The top of the repository |
| `install` | The command that installs the packages | Nothing runs |
| `build` | The command to run before the deploy | Nothing runs |
| `runner` | The GitHub computer. It must be Linux x64. | `ubuntu-slim` |
| `timeout` | The limit in minutes | `5` |

`npm`, `bun`, `pnpm` and `yarn` are available in the commands. To choose the version, set `packageManager` in your `package.json`, for example `"bun@1.3.13"`.

## What it does

1. It gets the code and runs your commands.
2. It asks Exwave if this repository can deploy. If not, it stops before it builds the functions.
3. It builds all the functions. If one build fails, nothing changes in Exwave.
4. It sends the functions that are different from the live version.

It never deletes a function. When a live function is not in the repository, the run shows a warning.

## Security

- There is no Exwave key on GitHub. GitHub signs a message that names the repository, the branch and the run, and Exwave checks it.
- Your `install` and `build` commands do not receive the variables that ask GitHub for this message. They run in the same job, so use only packages that you trust.
- The workflow downloads two programs, and checks the SHA-256 of each: the [Exwave CLI](https://github.com/exwave-nexus/exwave-cli/releases) and [edge-runtime](https://github.com/supabase/edge-runtime) (MIT license), which builds the functions. The release `edge-runtime-1.80.0` of this repository holds the program of the official image, unchanged.

## For maintainers

- **Test:** `.github/workflows/test.yml` runs the workflow on the projects of `tests/`. `tests/fake-api.mjs` replaces Exwave and checks GitHub's signature.
- **New CLI:** after its release, run `scripts/use-cli.sh <version>`.
- **New edge-runtime:** it must be the version that Exwave Functions runs (`EDGE_RUNTIME_VERSION` in the CLI). Compress the program with `zstd -19 --long=27`, publish it as a release, then change its URL and checksum in `functions.yml`.
- **Publish:** developers use the tag `v1`, so moving it changes the deploys of every customer. Each move needs an approval.
