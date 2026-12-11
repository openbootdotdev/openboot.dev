---
title: Back Up and Restore Your Mac Development Setup
description: Move your development environment to a new Mac. Restore Homebrew packages from a Brewfile or use OpenBoot Snapshot to bring over tools, shell settings, and macOS preferences.
group: Features
order: 4
---

# Back Up and Restore Your Mac Development Setup

Moving to a new Mac? Use OpenBoot Snapshot to capture your installed tools and supported settings, then review and restore them on the new machine. Keep the snapshot as a local JSON file or publish it as an install link.

If you're setting up a Mac without an existing environment to copy, start with the [new Mac developer setup guide](/docs/new-mac-developer-setup).

## Choose a Brewfile or an OpenBoot snapshot

| Choose | What it restores |
|--------|------------------|
| **Brewfile** | The packages and apps in your Homebrew Bundle inventory. Use it if you manage shell settings and macOS preferences separately. |
| **OpenBoot Snapshot** | Homebrew packages, captured global tools, and supported settings such as Oh My Zsh plugins, selected Git settings, and macOS preferences. Use it to move more of your development environment in one pass. |

Both record what to reinstall. Keep project files, local databases, SSH keys, and credentials in your usual migration workflow. Use your project's version files to select the required language runtimes on the new Mac.

## Migrate with OpenBoot Snapshot

### 1. Capture the old Mac

Open Terminal on the old Mac and run the interactive capture.

```bash
openboot snapshot
```

Don't have OpenBoot on the old Mac yet? You can run the installer with the `snapshot` subcommand.

```bash
curl -fsSL https://openboot.dev/install.sh | bash -s -- snapshot
```

Review the capture and choose **Save locally**. Copy `~/.openboot/snapshot.json` to the new Mac, for example as `~/openboot-snapshot.json`. If the capture reports missing steps, check which items were omitted before relying on the file.

### 2. Preview the restore on the new Mac

With Homebrew ready, install OpenBoot on the new Mac. See the installation options in [Quick Start](/docs/quick-start).

```bash
brew install openbootdotdev/tap/openboot
openboot snapshot --import "$HOME/openboot-snapshot.json" --dry-run
```

Review the package list in the editor and confirm to see the dry-run plan. This is a good time to spot old tools you no longer need or packages that may differ between Intel and Apple Silicon.

### 3. Restore and verify

Run the import again without `--dry-run` and review your selections before confirming. Selections from a preview aren't written back to your snapshot file.

```bash
openboot snapshot --import "$HOME/openboot-snapshot.json"
```

Open a new terminal after the restore. Check your installed packages and the Git identity your commits will use.

```bash
brew list --formula
brew list --cask
git config --get user.name
git config --get user.email
```

If you captured `ripgrep`, run `rg --version`. If you included an editor, open it to check that it launches. Then run the setup and tests for the first project you plan to work on. Restore your own dotfiles separately or configure their repository in OpenBoot. [Dotfiles & Shell](/docs/dotfiles-shell)

## Move Homebrew packages with a Brewfile

On the old Mac, export your inventory to a fresh file.

```bash
brew bundle dump --file="$HOME/Brewfile.migration"
```

Copy the file to the new Mac and review its taps and package entries. From the new Mac, restore the list and check for missing entries.

```bash
brew bundle install --no-upgrade --file="$HOME/Brewfile.migration"
brew bundle check --no-upgrade --file="$HOME/Brewfile.migration"
```

`--no-upgrade` skips upgrading tools that are already installed. Homebrew can still install current versions of missing packages. [Homebrew Bundle documentation](https://docs.brew.sh/Brew-Bundle-and-Brewfile)

## What it captures

| Category | What's scanned | How |
|----------|----------------|-----|
| **Homebrew formulae** | Top-level CLI tools (not dependencies) | `brew leaves` |
| **Homebrew casks** | Installed GUI apps | `brew list --cask` |
| **Homebrew taps** | Third-party repositories | `brew tap` |
| **NPM globals** | Globally installed npm packages | `npm list -g` |
| **macOS preferences** | Whitelisted developer settings | Curated list |
| **Shell config** | Oh-My-Zsh theme and plugins | `.zshrc` parsing |
| **Git config** | user.name, user.email, editor, default branch | `~/.gitconfig` |
| **Dev tools** | Go, Node, Python, Rust, Java, Ruby, Docker | Version detection |

> Only whitelisted data is captured. No SSH keys, API tokens, `.env` files, or credentials — ever.

## How it works

**1. Scan.** OpenBoot scans your system with real-time progress:

```
✓ Homebrew Formulae    28 found
✓ Homebrew Casks       12 found
✓ macOS Preferences     9 found
✓ Shell Environment     scanned
✓ Git Config            scanned
```

**2. Review (TTY only).** A full-screen TUI editor lets you customize what's included:

- Tabs: Formulae, Casks, NPM Packages, macOS Preferences
- **Space** to toggle items on/off
- **`/`** to search, **`a`** to select all in a category
- Taps, Shell, Git, and Dev Tools are shown as read-only

**3. Choose a destination.** Either via flag or the interactive menu.

## Destinations

Flags decide where the snapshot goes. Without flags, behavior depends on whether stdout is a TTY.

| Command | Result |
|---------|--------|
| `openboot snapshot` (TTY) | Interactive editor, then a menu to save locally / publish / both |
| `openboot snapshot` (piped) | JSON to stdout |
| `openboot snapshot --local` | Save to `~/.openboot/snapshot.json` |
| `openboot snapshot --publish` | Upload to openboot.dev |
| `openboot snapshot --local --publish` | Save **and** upload |
| `openboot snapshot --json` | JSON to stdout (explicit) |

### Piping

Since a piped stdout auto-switches to JSON, you can script around snapshots without extra flags:

```
openboot snapshot | jq '.packages.formulae'
openboot snapshot > my-setup.json
```

### Publishing

`--publish` uploads directly, no interactive menu:

```
openboot snapshot --publish
```

- If the machine is already synced to a config (from a previous install), `--publish` updates that config in place — no prompts for name/description/visibility.
- Otherwise you're asked for a name and visibility, then a new config is created.

Target an existing config by slug:

```
openboot snapshot --publish --slug my-config
```

After upload, you get a one-line install command:

```
curl -fsSL openboot.dev/yourname/my-setup | bash
```

## Restoring from a snapshot

Use `--import` to apply a snapshot to the current Mac:

```
openboot snapshot --import ~/.openboot/snapshot.json
openboot snapshot --import https://example.com/snapshot.json
openboot snapshot --import my-setup.json --dry-run
```

Before applying, a review editor lets you deselect anything you don't want. If the snapshot is partial (some capture steps failed), you'll be warned.

| Category | What's applied |
|----------|----------------|
| Homebrew formulae | `brew install` |
| Homebrew casks | `brew install --cask` |
| Homebrew taps | `brew tap` |
| NPM globals | `npm install -g` |
| Git config | `git config --global` for name/email — skipped if both are already set |
| Shell config | Oh-My-Zsh theme and plugins written to `.zshrc` — only if Oh-My-Zsh was captured |
| macOS preferences | `defaults write` for each captured preference |

## Flags

| Flag | What it does |
|------|-------------|
| `--local` | Save to `~/.openboot/snapshot.json` |
| `--publish` | Upload to openboot.dev |
| `--slug <slug>` | Target an existing config by slug (with `--publish`) |
| `--json` | Output JSON to stdout |
| `--dry-run` | Preview without saving, uploading, or installing |
| `--import <path>` | Restore from a local file or URL |

## Privacy & safety

Snapshots are designed to be safe to share:

- **Paths sanitized** — home directory references replaced with `~/`
- **Whitelisted preferences only** — no arbitrary system data is read
- **No secrets captured** — SSH keys, tokens, credentials never included
- **Full control** — you review and deselect anything before uploading

Before publishing, check whether you're comfortable sharing your Git identity, package list, and any captured dotfiles repository URL. For a move between your own Macs, the local file is enough.

See [Config Options](/docs/config-options) for the full list of macOS preferences that can be captured.
