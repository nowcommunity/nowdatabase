### Github actions

This project utilizes Github actions for linting, testing and building the project. At the moment
pull requests cannot be merged if the all of the pull-request-actions do not pass.

The following actions are run on every pull request:

- `lint.yaml`
  - Lints the whole project and fails if there is linting issues
- `api-tests.yaml`
  - Runs api tests inside Docker, passes if all tests pass
- `e2e.yaml`
  - Runs e2e tests inside Docker, passes if all tests pass
- `unit-tests.yaml`
  - Runs all unit tests, passes if all tests pass

And the following are run on only merges to main:

- `build.yaml`
  - Builds staging version of both backend and frontend and creates Github package out of
    both of them. If the triggering event happens to be a release, a production package is made.
- `phpmyadmin.yaml`
  - Builds the patched phpMyAdmin image and creates a Github package


### Renovate

This project uses [Renovate](https://docs.renovatebot.com/) to automatically open pull requests when updates to packages are available. These PRs are NOT merged automatically, and should always be reviewed/manually tested before merging.

The configuration for Renovate can be changed by modifying the [renovate.json](https://github.com/nowcommunity/nowdatabase/blob/49f3a1c5d04e5f15fc0ce98c608752d0c1a1f97f/renovate.json) file in the project root. The project currently uses the recommended config options from Renovate, except it also sets `minimumReleaseAgePackageManagerSync` to true, which makes Renovate respect the `min-release-age` settings inside the `.npmrc` files.

See [Renovate configuration overview](https://docs.renovatebot.com/config-overview/) for an overview and [Configuration Options](https://docs.renovatebot.com/configuration-options/) for all config options. For example, if Renovate opens too many PRs, it can be configured to only open 1 PR per day, only open PRs during specific weekdays, or only have a total of 5 PRs open at once.
