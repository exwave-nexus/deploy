# Exwave deploy

A GitHub Actions workflow that deploys the settings, the [functions](https://www.exwave.net/docs/functions/) and the files of a game each time you push. Each environment of the game follows one branch: for example, `dev` follows `dev` and production follows `main`.

## Set it up

In your repository, run:

```sh
exwave ci setup
```

The command asks which branch each environment follows, saves it in Exwave, and writes a workflow file. Commit the file and push it to each of these branches.

The workflow file calls the workflow of this repository:

```yaml
jobs:
  deploy:
    uses: exwave-nexus/deploy/.github/workflows/deploy.yml@v2
    with:
      game: 6f1c2a10-0000-4000-8000-000000000000
      project: apps/backend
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
| `project` | The folder with `exwave.toml` | The top of the repository |
| `directory` | The folder where the commands run | The top of the repository |
| `install` | The command that installs the packages | Nothing runs |
| `build` | The command to run before the deploy | Nothing runs |
| `runner` | The GitHub computer. It must be Linux x64. | `ubuntu-slim` |
| `timeout` | The limit in minutes | `15` |

`npm`, `bun`, `pnpm` and `yarn` are available in the commands. To choose the version, set `packageManager` in your `package.json`, for example `"bun@1.3.13"`.

## What it does

1. It asks Exwave which environment follows the branch. If there is none, the run ends there, green.
2. It gets the code and runs your commands.
3. It compares the files with the live ones, and builds all the functions. If something fails here, nothing changes in Exwave.
4. It applies the settings in `exwave.toml`, if there are any. Then it sends the functions that are different from the live version, and makes the files live.

If the run fails during step 4, start it again: it finishes the job.

When `exwave.toml` has settings, step 4 compares the files after it applies them, because a file can be open to a new player group.

The variables that the file sets reach the functions after the upload, so a new function runs for a few seconds without the variables of its own sheet. Exwave stores hidden values, never the file: when one is missing, the run stops before the functions and names it.

It never deletes a function or a setting. When a live function is not in the repository, the run shows a warning. It never deploys a game server.

It does not download Git LFS files. It takes them from the version in `exwave-assets.lock`, and stops when that version has other files.

## Security

- There is no Exwave key on GitHub. GitHub signs a message that names the repository, the branch and the run, and Exwave checks it. Exwave chooses the environment: nothing in the repository can choose another one.
- Everyone who can push to a branch can change the environment that follows it. Protect the branch of production on GitHub.
- Your `install` and `build` commands do not receive the variables that ask GitHub for this message. They run in the same job, so use only packages that you trust.
- The workflow downloads two programs, and checks the SHA-256 of each: the [Exwave CLI](https://github.com/exwave-nexus/exwave-cli/releases) and [edge-runtime](https://github.com/supabase/edge-runtime) (MIT license), which builds the functions. The release `edge-runtime-1.80.0` of this repository holds the program of the official image, unchanged.

## For maintainers

- **Test:** `.github/workflows/test.yml` runs the workflow on the projects of `tests/`. `tests/fake-api.mjs` replaces Exwave and checks GitHub's signature.
- **New CLI:** after its release, run `scripts/use-cli.sh <version>`.
- **New edge-runtime:** it must be the version that Exwave Functions runs (`EDGE_RUNTIME_VERSION` in the CLI). Compress the program with `zstd -19 --long=27`, publish it as a release, then change its URL and checksum in `deploy.yml`.
- **Publish:** developers use the tag `v2`, so moving it changes the deploys of every customer. Each move needs an approval. The tag `v1` holds the older workflow, for functions only, and never moves.
