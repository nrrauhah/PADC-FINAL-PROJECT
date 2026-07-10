let socket = null;

const connectBtn =
    document.getElementById(
        "connectBtn"
    );

const sendBtn =
    document.getElementById(
        "sendBtn"
    );

const usernameInput =
    document.getElementById(
        "username"
    );

const roleSelect =
    document.getElementById(
        "role"
    );

const messageInput =
    document.getElementById(
        "message"
    );

const chatBox =
    document.getElementById(
        "chatBox"
    );

const userList =
    document.getElementById(
        "userList"
    );

const serverName =
    document.getElementById(
        "serverName"
    );

let username = "";
let role = "";

let currentPort =
    window.location.port ||
    "3000";

connectBtn.addEventListener(
    "click",
    () => {

        username =
            usernameInput.value.trim();

        role =
            roleSelect.value;

        if (username === "") {
            alert(
                "Please enter username."
            );
            return;
        }

        connectSocket();

        connectBtn.disabled =
            true;

        usernameInput.disabled =
            true;

        roleSelect.disabled =
            true;
    }
);

function connectSocket() {

    socket =
        new WebSocket(
            `ws://localhost:${currentPort}`
        );

    socket.onopen = () => {

        serverName.textContent =
            currentPort === "3000"
                ? "Server 1"
                : "Server 2";

        socket.send(
            JSON.stringify({
                type:
                    "join",
                username,
                role
            })
        );
    };

    socket.onmessage =
        (event) => {

            const data =
                JSON.parse(
                    event.data
                );

            if (
                data.type ===
                "message"
            ) {
                addMessage(
                    data
                );
            }

            if (
                data.type ===
                "users"
            ) {
                updateUsers(
                    data.users
                );
            }
        };

    socket.onclose = () => {

        serverName.textContent =
            "Reconnecting...";

        currentPort =
            currentPort ===
            "3000"
                ? "3001"
                : "3000";

        setTimeout(() => {
            connectSocket();
        }, 2000);
    };

    socket.onerror = () => {
        socket.close();
    };
}

sendBtn.addEventListener(
    "click",
    sendMessage
);

messageInput.addEventListener(
    "keypress",
    (e) => {

        if (e.key === "Enter") {
            sendMessage();
        }
    }
);

function sendMessage() {

    const text =
        messageInput.value.trim();

    if (
        text === "" ||
        socket == null ||
        socket.readyState !==
            WebSocket.OPEN
    ) {
        return;
    }

    socket.send(
        JSON.stringify({
            type:
                "message",
            username,
            role,
            text
        })
    );

    messageInput.value = "";
}

function addMessage(data) {

    const div =
        document.createElement(
            "div"
        );

    div.className =
        "message";

    div.innerHTML = `
        <strong>
            ${data.role}
        </strong>
        -
        ${data.username}
        <br>
        ${data.text}
        <br>
        <small>
            ${data.time}
        </small>
    `;

    chatBox.appendChild(
        div
    );

    chatBox.scrollTop =
        chatBox.scrollHeight;
}

function updateUsers(users) {

    userList.innerHTML = "";

    users.forEach(user => {

        const li =
            document.createElement(
                "li"
            );

        li.innerHTML = `
            🟢
            <strong>
                ${user.username}
            </strong>
            <br>
            <small>
                ${user.role}
            </small>
        `;

        userList.appendChild(
            li
        );
    });
}