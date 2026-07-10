const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const { createClient } = require("redis");

const app = express();
const PORT = 3001;

app.use(express.static("public"));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const publisher = createClient({
    url: "redis://127.0.0.1:6379"
});

const subscriber = createClient({
    url: "redis://127.0.0.1:6379"
});

const redis = createClient({
    url: "redis://127.0.0.1:6379"
});

const MESSAGE_CHANNEL = "notifications";
const USER_CHANNEL = "users";

function broadcast(data) {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
}

async function broadcastUsers() {

    const allUsers =
        await redis.hGetAll(
            "connectedUsers"
        );

    const users =
        Object.values(allUsers)
            .map(user =>
                JSON.parse(user)
            );

    broadcast({
        type: "users",
        users
    });
}

wss.on("connection", (ws) => {

    console.log("User connected.");

    ws.on("message", async (data) => {

        const message =
            JSON.parse(data);

        // Join
        if (message.type === "join") {

            ws.username =
                message.username;

            ws.role =
                message.role;

            const user = {
                username:
                    message.username,
                role:
                    message.role
            };

            await redis.hDel(
                "connectedUsers",
                message.username
            );

            await redis.hSet(
                "connectedUsers",
                message.username,
                JSON.stringify(user)
            );

            console.log(
                `${message.username} is connected (${message.role})`
            );

            await publisher.publish(
                USER_CHANNEL,
                "update"
            );

            return;
        }

        // Message
        if (message.type === "message") {

            const outgoing = {
                type: "message",
                username:
                    message.username,
                role:
                    message.role,
                text:
                    message.text,
                server:
                    PORT,
                time:
                    new Date()
                        .toLocaleString()
            };

            await publisher.publish(
                MESSAGE_CHANNEL,
                JSON.stringify(
                    outgoing
                )
            );
        }
    });

    ws.on("close", async () => {

        if (ws.username) {

            console.log(
                `${ws.username} disconnected`
            );

            await redis.hDel(
                "connectedUsers",
                ws.username
            );

            await publisher.publish(
                USER_CHANNEL,
                "update"
            );
        }
    });
});

async function startRedis() {

    await publisher.connect();
    await subscriber.connect();
    await redis.connect();

    await subscriber.subscribe(
        MESSAGE_CHANNEL,
        (message) => {

            const data =
                JSON.parse(message);

            broadcast(data);
        }
    );

    await subscriber.subscribe(
        USER_CHANNEL,
        async () => {

            await broadcastUsers();
        }
    );

    console.log(
        `Redis connected on Server ${PORT}`
    );
}

startRedis().catch(console.error);

server.listen(PORT, () => {
    console.log(
        `Server 2 running on http://localhost:${PORT}`
    );
});