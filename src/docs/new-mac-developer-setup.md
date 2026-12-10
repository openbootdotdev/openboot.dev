---
title: Set Up a New Mac for Development
description: Set up a new Mac for coding with Xcode Command Line Tools, Homebrew, Git, and your project runtimes. Restore a Brewfile or migrate your setup with OpenBoot.
group: Overview
order: 3
---

# Set Up a New Mac for Development

Start with the command-line tools, Homebrew, and the tools your first project needs. If you're moving from another Mac, bring over your package list and dotfiles before rebuilding your setup by hand.

## Set up with OpenBoot

On a fresh Mac, the installer adds Xcode Command Line Tools and Homebrew if needed, installs OpenBoot, and opens the package picker.

```bash
curl -fsSL https://openboot.dev/install.sh | bash
```

Start with the `developer` preset if you want tools such as Node, Go, and VS Code. Review the package list, shell setup, and macOS preferences before you confirm. Open a new terminal when the run finishes. [Quick Start](/docs/quick-start)

## Set up manually

### 1. Install Xcode Command Line Tools and Homebrew

Run `xcode-select --install` and finish the macOS prompt. Run `xcode-select -p` afterward to verify the tools are available. Install the full Xcode app if your project needs the Xcode IDE or SDKs such as iOS. [Apple's Command Line Tools guide](https://developer.apple.com/documentation/xcode/installing-the-command-line-tools/)

Follow the Homebrew installer’s shell setup instructions, then open a new terminal and run `brew --version`. The default Homebrew prefix is `/opt/homebrew` on Apple Silicon and `/usr/local` on Intel. If `brew` is missing from your `PATH`, check that you ran the installer’s `brew shellenv` step for your Mac. [Homebrew installation](https://brew.sh/)

### 2. Install the tools your projects need

If your team maintains a Brewfile, review it and run `brew bundle install --file=./Brewfile` from the repository. For a fresh personal setup, these are reasonable starting points if you use Git, search source code, and work with JSON.

```bash
brew install git ripgrep jq
```

Check each project’s README and version files such as `.nvmrc` or `.python-version` before installing a runtime. If you haven't set up Git on this Mac, set the name and email you want on your commits.

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

Set up access to your Git host with SSH or HTTPS so you can clone your first project.

## Move your setup from another Mac

On your old Mac, export the packages Homebrew can track.

```bash
brew bundle dump --file="$HOME/Brewfile.migration"
```

Copy that file to your home directory on the new Mac. Review any taps and entries you no longer need, then install the list.

```bash
brew bundle install --no-upgrade --file="$HOME/Brewfile.migration"
```

A Brewfile records what to install. Move your dotfiles, project files, and credentials through your normal migration process. [Homebrew Bundle documentation](https://docs.brew.sh/Brew-Bundle-and-Brewfile)

For a setup that also includes supported macOS preferences and shell settings, run `openboot snapshot` on the old Mac. Review what it captures and save it locally or publish it as an install link. On the new Mac, use that link or copy the local JSON and run `openboot install --from ./snapshot.json` with the path to your copy. If your dotfiles live in Git, you can add that repository to your OpenBoot config. [Snapshot](/docs/snapshot) · [Dotfiles & Shell](/docs/dotfiles-shell)

## Check your setup

Open a new terminal and verify that `brew --version` and `git --version` work. Clone the project you plan to work on first, check that its runtime matches the required version, and run its documented setup and test commands. That gives you a working project and a concrete way to verify the next Mac you set up.
