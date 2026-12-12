# Quickstart

## Join the Server

Download the [BlockChain modpack](https://modrinth.com/modpack/blockchain) and join the server at `blockchain.hackclub.com`.

You must be added to the server whitelist. [Log in to BlockChain](https://blockchain.hackclub.com/auth) if you haven't already.

## Get connected

You should get a free basic computer when you join the server.

At this point, you are free to go on and write a program. (see [Setup Hackatime](#setup-hackatime) below)

However, if you want to interact with other players programs, you'll probably want to connect to the BlockChain Protocol (BCP). Grab a wireless modem (you'll need a ender pearl to craft one, or ask a friend for one) and run the `blockchain` command in the in-game console. You'll need to register the computer [here](/computers).

Careful: if someone else gains access to your computer, they can sign messages on your behalf. Make sure to keep your computer safe.

## Claim land

You'll want to claim some land to protect your computer and buildings. Use the `'` (single quote) key to open the OPAC menu, or use the `/opac-` commands.

### Force load chunks

By default, computers will shut off when you leave the area or server. To prevent this, force load the chunks your computer is in:

1. Stand near your computer and press `'` (single quote) to open the Open Parties and Claims (OPAC) chunk map (or use `/opac-claims` commands).
2. Claim the chunk(s) containing your computer if you haven't already.
3. Toggle force-loading on the claimed chunk(s) in the OPAC map (or via `/opac-claims`) so your computer keeps running while you're away.

Please only force-load the chunk(s) your computer actually needs—do not force-load extra chunks unnecessarily, as it consumes server resources.

Also, if the server were to crash, your computer will shut off. You can register your computer for auto-startup [here](/autostart) (or directly in-game with the `blockchain` command).

## Setup Hackatime

Go to the [Hackatime Setup](https://hackatime.hackclub.com/setup).

If you don't already have an editor, this setup will help you get one.

## Install Git

You'll need Git to keep track of your work. [Get it here.](https://git-scm.com/install/)

## Create your repo

Go to [GitHub](https://github.com) and create a new repository.

Next, type this command into your terminal:

```bash
git clone <your-repo-url>
```

(where `<your-repo-url>` is the URL of the repository you just created).

## Commit your work

You should commit frequently. Aim to commit **more than once an hour**.

If your using VSCode, the source control tab will help you commit. [Learn how to use it here.](https://code.visualstudio.com/docs/sourcecontrol/overview)

Otherwise, you can use the following commands:

```bash
git add .  # stages all changed files
git commit -m "<your commit message>"
git push  # uploads your changes to GitHub
```

## Write your code

ComputerCraft: Tweaked uses Lua for programming. Create a file ending in `.lua` (e.g., `hello_world.lua`).

Try writing some Lua code:

```lua
print("Hello World!")
```

If you have a computer in the game, simply drag your Lua file onto it.

You can then run it by typing it's name into the in-game console (e.g., `hello_world`).
