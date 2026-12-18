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

The configuration for Renovate can be changed by modifying the [renovate.json](../../renovate.json) file in the project root. 

The current Renovate config:
- Sets `minimumReleaseAgePackageManagerSync` to true, which makes Renovate respect the `min-release-age` settings inside the `.npmrc` files
- Sets `rebaseWhen` to `behind-base-branch`, which automatically rebases PRs made by Renovate whenever they are behind main
- (NOTE: This does not work! Merging any branch still causes all other Renovate PRs to rebase!) Sets `commitHourlyLimit` to 2, which limits the amount of commits Renovate can make in its PRs. This also includes rebases, so updates to main do not cause every Renovate PR to update simultaneously
- Sets `prConcurrentLimit` to 5, which limits the amount of PRs that can Renovate can have open simultaneously. This is here since I could not get the `commitHourlyLimit` option to work.
- Sets `lockfileMaintenance` to `true`, which should create one PR per week (around monday by default) which deletes and regenerates `package-lock.json` files. This updates dependencies that are in those files but not in `package.json` to their latest versions, which Renovate normally does not do.
- Every other config is set to according to the [config:recommended](https://docs.renovatebot.com/presets-config/#configrecommended) preset.

See [Renovate configuration overview](https://docs.renovatebot.com/config-overview/) for an overview and [Configuration Options](https://docs.renovatebot.com/configuration-options/) for all config options. For example, if Renovate opens too many PRs, it can be configured to only open 1 PR per day, only open PRs during specific weekdays, or only have a total of 5 PRs open at once.
