<p align="center">
  <img src="app/img/logo.svg" alt="StreamISO" width="420">
</p>

# StreamISO for Samsung TV

A Samsung TV (Tizen) app for [StreamISO](https://github.com/getstreamiso/streamiso), the self-hosted library that plays your
DVD images and audio CD images with their real menus. It has its own screens and controls, made for the remote. You need a
running StreamISO server. To learn more about StreamISO itself, see [its repository](https://github.com/getstreamiso/streamiso).

> **Vibe coded:** written with an AI assistant ([Claude](https://claude.ai)) and tested by the author.
> **Early prototype:** tested on one TV, a 2020 model with Tizen 5.5.

| | |
|---|---|
| ![Catalog](docs/screenshots/catalog.jpg) | ![DVD controls](docs/screenshots/dvd-bar.jpg) |

## Which TVs

Samsung TVs from 2020 on (Tizen 5.5 or newer). The code is kept to what Chromium M69, the 2020 engine, understands. Every
model shows the video the same way: the stream page of StreamISO's player in an iframe.

| Model year | Tizen | Engine | Status |
|---|---|---|---|
| 2020 | 5.5 | Chromium M69 | Tested with the earlier player (Neko). The current player's page plays a DVD in Chromium 69 with H.264 on a PC; not yet seen on the TV |
| 2021 (for example AU8000) | 6.0 | Chromium M76 | Tested with the earlier player (Neko); not yet with the current one |
| 2022 and later | 6.5+ | Chromium M85+ | Expected to work, not tested |

Older TVs have not been tried.

## Installing

### Prerequisites

- A PC and a Samsung TV on the same network
- [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html), with
  **Certificate Manager**, **TV Extensions** and **Samsung Certificate Extension** from its Package Manager
- A Samsung account, for the certificate
- `tizen` and `sdb` on your `PATH` (in `tizen-studio/tools/ide/bin` and `tizen-studio/tools`)

### 1. Set up the server

The app needs a StreamISO server with accounts (newer than 0.7): open StreamISO in a browser once to create the first
account. The
TV logs in with an account, like a browser, and shows among that account's devices (Account, Devices), where it can be
logged out.

### 2. Turn on developer mode on the TV

1. Open **Apps** and enter `12345`.
2. Set **Developer mode** to **On**, and enter your PC's IP address.
3. Restart the TV.

### 3. Connect to the TV

```sh
sdb connect YOUR_TV_IP
sdb devices
```

Note the device name that `sdb devices` shows, for example `UN58TU7020`.

### 4. Create a certificate

In Tizen Studio, open **Tools > Certificate Manager** and add a **Samsung** profile for **TV**, with the TV still connected.

### 5. Build and install

```sh
git clone https://github.com/getstreamiso/streamiso-tizen.git
cd streamiso-tizen/app
tizen build-web -e ".*"
tizen package -t wgt -s YOUR_PROFILE -o .. -- .buildResult
cd ..
tizen install -n StreamISO.wgt -t YOUR_DEVICE_NAME
```

If the install fails with error 1010, check the certificate.

**More than one TV:** a Samsung certificate only works on the TVs it lists (by their DUID). For another TV, turn on its
developer mode, connect it with `sdb connect`, and in **Certificate Manager** create a new profile, or edit the
distributor certificate of the one you have, with that TV connected so its DUID is added. Then package again and install
with that TV's device name.

**Updating:** install the new `.wgt` over the old one, signed with the same author certificate. If the install fails with
error 118 (`Author certificate not match`), the package was signed with another profile than the installed app, for
example the profile made for another TV. Package it with the profile the app was first installed with, or uninstall the
app from the TV first (this erases its servers and logins).

### 6. Open the app

Open **StreamISO** in **Apps**. The first screen is **Servers**:

- **On this network:** the app looks for StreamISO servers on the TV's network (port 8080) and lists them. Press OK on one
  to add it. **Search the network** looks again.
- **Add a server:** by its address, for example `192.168.0.10:8080` (the port is 8080 if you leave it out), for a server
  the search does not find (another port, another network, or its Tailscale address: see
  [Using it away from home](#using-it-away-from-home-tailscale)). A server has one address.

Then log in to the server, in one of two ways:

- **With a code:** the TV shows a 6-digit code. On a phone or computer, open StreamISO, go to **Account**, **Quick
  Connect**, and type it (or open the address the TV shows). The TV logs in as you. No typing with the remote.
- **With your password:** your StreamISO name and password (or your Jellyfin ones, when the server lets Jellyfin
  accounts in). Press OK on a field to type.

The TV remembers the server and the login, and opens that server's library by itself the next time. **Switch server**,
at the top of the library, goes back to the servers: to open another one, add one, change a server's address
(**Edit**), or **Remove** it (which also logs the TV out of it). Each server shows whether it answers and who is logged
in there.

The library works as StreamISO's web page does: a tab for your favorites and one for each library your account sees,
the collections (the films of a story) as wide cards above everything else, each opening a page with its films, and OK on a disc opens its page, with its backdrop, details (with the IMDb, Rotten Tomatoes and Metacritic ratings when the server has an OMDb key), **Play** (or **Continue** and **Start over**), **Watched**
and **Favorite**, and below them the episodes, chapters (with their stills), extras, tracks, the menu, audio and
subtitle languages, cast and technical details. OK on a chapter, an episode, an extra or a CD's track plays from there,
and on a person opens their page with the discs they are in. On a CD, OK on the artist, the year or a genre opens that
page: the artist's picture and story (from MusicBrainz and Wikipedia) and their albums, the CDs of the decade, or the
discs of the genre. **Mix** there plays their tracks shuffled, and **Radio** goes on to CDs alike in genre and years.
While a CD plays, **Lyrics** shows the words of the track (from LRCLIB) in the place of the tracks, the line being sung
lit when they are timed. Back returns to the library, and leaving a disc returns to
its page.

While a disc opens, the TV shows its cover, its name and where the opening is: **Opening the disc**, then
**Connecting the video**.

If the video stops while a disc plays (the network or the server), the app opens the stream again by itself, without
reopening the disc. If it keeps stopping, it says so and offers to try again.

The app speaks Portuguese on a TV set to Portuguese, and English otherwise.

## Using it away from home (Tailscale)

Do not open StreamISO's ports on your router. To reach the server from another place, use
[Tailscale](https://tailscale.com), a private VPN between your own devices, set up on the server as the
[StreamISO README](https://github.com/getstreamiso/streamiso#watching-from-another-network-tailscale) describes (Tailscale
on the server, and its Tailscale IP added to `SERVER_IP`).

Samsung TVs have no Tailscale app, so a TV can only use it through a device on its own network that does: a router with
Tailscale (OpenWrt, GL.iNet and some others offer it), or a PC or Raspberry Pi set up as a
[subnet router](https://tailscale.com/kb/1019/subnets) for that network, with the TV's network sending the
`100.64.0.0/10` range to it. Then, in the server's **Edit**, type the server's Tailscale address
(`100.101.102.103:8080`) as its address: it answers at home too, through the same device.

A TV that stays at home does not need any of this: the home address is enough.

## Development

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for the remote's keys, running the app on a PC, the tests and what still needs checking on a TV.

## License

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE). "StreamISO" is not affiliated with Stremio or with Samsung.
