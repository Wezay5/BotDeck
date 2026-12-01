# BotDeck

**A modern Discord Bot Management Dashboard.**

BotDeck is a web-based control panel designed to manage Discord bots through a clean and intuitive interface. Connect your bot, manage your servers, moderate members, and control Discord resources from one place.

## ✨ Features

### 🤖 Bot Connection
- Connect your Discord bot using its token.
- Display bot identity and connection status.
- Automatically disconnect when the dashboard session ends.
- Keep the bot token in server-side memory during the session.
- No token stored in browser cookies, Local Storage, or Session Storage.

### 💬 Message Management
- Send messages to text channels.
- Create rich embeds with titles, descriptions, colors, images, and footers.
- Read recent messages.
- Edit and delete messages.
- Pin and unpin messages.
- Add reactions.
- Send direct messages.

### 🛡️ Moderation
- Bulk-delete recent messages.
- Kick members.
- Ban and unban members.
- Temporarily timeout members.
- Change member nicknames.
- View the server ban list.

### 👥 Members & Roles
- View server members.
- Add or remove roles from members.
- Create and delete roles.
- Configure role colors, visibility, and mention permissions.
- View available server roles.

### 📁 Channel Management
- Create text, voice, announcement, forum, and category channels.
- Rename and edit channels.
- Configure slow mode.
- Delete channels.
- Generate invite links.
- View server channels.

### ⚙️ Server Management
- View server information and statistics.
- Rename the server.
- View active invitations.
- List server emojis.
- Create webhooks.
- Make the bot leave a server.

### 🔗 Developer Tools
- Generate JavaScript examples for Discord API actions.
- Get ready-to-use message and role management code.

## 🖥️ Installation

### Requirements
- Node.js 18 or newer
- A Discord bot created in the [Discord Developer Portal](https://discord.com/developers/applications)

### Windows

1. Download or clone this repository.
2. Open the `BotDeck` folder.
3. Run `start.bat`.
4. Wait for the required dependencies to install.
5. Open [http://localhost:3000](http://localhost:3000).
6. Enter your Discord bot token.

### Manual installation

```bash
npm install
npm start
```

## 🔐 Security

- Never publish your Discord bot token.
- Never commit `.env` files or private credentials.
- BotDeck keeps the token in server-side memory during the active session.
- The server listens on `127.0.0.1` by default.
- Use HTTPS and proper authentication before deploying the dashboard to a public server.

**Important:** The token must be available to the server that connects to Discord. It cannot be hidden from the machine running BotDeck.

## ⚠️ Important Notes

- GitHub is used to host the source code. It does not keep your bot online.
- GitHub Pages cannot run the Node.js backend.
- A running Node.js server is required.
- The bot disconnects when the dashboard session ends or its heartbeat expires.
- BotDeck currently manages Discord through the Discord API. It does not automatically create custom slash commands or bot automations.

## 🧰 Technologies

- HTML5
- CSS3
- JavaScript
- Node.js
- Discord.js
- Discord REST API
- Discord Gateway

## 📂 Project Structure

```text
BotDeck/
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   └── api.js
├── index.html
├── server.js
├── package.json
├── start.bat
├── README.md
└── LICENSE
```

## 📜 License

This project is distributed under the MIT License. See the `LICENSE` file for details.

---

**BotDeck**  
*Your Discord bots. One dashboard.*
