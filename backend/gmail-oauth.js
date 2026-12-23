const fs = require("fs");
const path = require("path");
const http = require("http");
const { google } = require("googleapis");

const CREDENTIALS_PATH = path.join(
    __dirname,
    "..",
    "credentials",
    "oauth-client.json"
);

const TOKEN_PATH = path.join(
    __dirname,
    "..",
    "credentials",
    "gmail-token.json"
);

const credentials = JSON.parse(
    fs.readFileSync(CREDENTIALS_PATH, "utf8")
);

const { client_id, client_secret } = credentials.installed;

const REDIRECT_URI = "http://localhost:3000/oauth2callback";

const oauth2Client = new google.auth.OAuth2(
    client_id,
    client_secret,
    REDIRECT_URI
);

const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: ["https://www.googleapis.com/auth/gmail.send"]
});

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, REDIRECT_URI);

    if (url.pathname !== "/oauth2callback") {
        res.writeHead(404);
        return res.end("Not found");
    }

    const code = url.searchParams.get("code");

    if (!code) {
        res.writeHead(400);
        return res.end("Authorization code missing.");
    }

    try {
        const { tokens } = await oauth2Client.getToken(code);

        fs.writeFileSync(
            TOKEN_PATH,
            JSON.stringify(tokens, null, 2)
        );

        res.writeHead(200, {
            "Content-Type": "text/html"
        });

        res.end("<h2>CampusCart Gmail authorization successful!</h2><p>You can close this tab.</p>");

        console.log("\nGmail authorization successful!");
        console.log("Token saved successfully.");

        server.close();

    } catch (error) {
        console.error("Token exchange failed:", error.message);

        res.writeHead(500);
        res.end("Authorization failed. Check the terminal.");
        server.close();
    }
});

server.listen(3000, "127.0.0.1", () => {
    console.log("\nOpen this URL in your browser:\n");
    console.log(authUrl);
});