/**
 * All the API calls
 */

import dayjs from "dayjs";

const URL = "http://localhost:3001/api";

async function getTickets() {
  // call  /api/tickets
  const response = await fetch(URL + "/tickets");
  const tickets = await response.json();
  if (response.ok) {
    return tickets.map((e) => ({
      id: e.id,
      ownerId: e.ownerId,
      title: e.title,
      state: e.state,
      category: e.category,
      owner: e.owner,
      timestamp: dayjs(e.timestamp).format("YYYY-MM-DD HH:mm:ss"),
    }));
  } else {
    throw tickets;
  }
}

async function getTicketBlocks(id) {
  // call  /api/tickets/:id
  const response = await fetch(URL + `/tickets/${id}`, {
    method: "GET",
    credentials: "include",
  });
  const ticketBlocks = await response.json();
  let jsonResponse;
  if (response.ok) {
    if (ticketBlocks.blocks == 0) {
      jsonResponse = {
        ticket: ticketBlocks.ticket.description,
        blocks: [],
      };
    } else {
      jsonResponse = {
        ticket: ticketBlocks.ticket.description,
        blocks: ticketBlocks.blocks.map((block) => ({
          id: block.id,
          text: block.text,
          owner: block.author,
          timestamp: dayjs(block.timestamp).format("YYYY-MM-DD HH:mm:ss"),
        })),
      };
    }
    return jsonResponse;
  } else {
    throw ticketBlocks;
  }
}

async function logIn(credentials) {
  let response = await fetch(URL + "/sessions", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(credentials),
  });
  if (response.ok) {
    const user = await response.json();
    return user;
  } else {
    const errDetail = await response.json();
    throw errDetail.message;
  }
}

async function logOut() {
  await fetch(URL + "/sessions/current", {
    method: "DELETE",
    credentials: "include",
  });
}

async function getUserInfo() {
  const response = await fetch(URL + "/sessions/current", {
    credentials: "include",
  });
  const userInfo = await response.json();
  if (response.ok) {
    return userInfo;
  } else {
    throw userInfo;
  }
}

async function getAuthToken() {
  const response = await fetch(URL + "/auth-token", {
    credentials: "include",
  });
  const token = await response.json();
  if (response.ok) {
    return token;
  } else {
    throw token; 
  }
}

async function updateState(id, state) {
  // call  PUT /api/tickets/:id/state
  const newState = state === "open" ? "closed" : "open";
  const response = await fetch(URL + `/tickets/${id}/state`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ id: id, state: newState }),
  });
  const jsonResponse = await response.json();
  if (response.ok) {
    return jsonResponse;
  } else {
    throw jsonResponse;
  }
}

async function updateCategory(id, newCategory) {
  // call  PUT /api/tickets/:id/category
  const response = await fetch(URL + `/tickets/${id}/category`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ id: id, category: newCategory }),
  });
  const jsonResponse = await response.json();
  if (response.ok) {
    return jsonResponse;
  } else {
    throw jsonResponse;
  }
}

async function addAdditionalBlock(id, text) {
  // call  POST /api/tickets/:id
  const response = await fetch(URL + `/tickets/${id}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ id: id, text: text }),
  });
  const newBlock = await response.json();
  if (response.ok) {
    return newBlock;
  } else {
    throw newBlock;
  }
}

async function addTicket(ticket) {
  // call  POST /api/tickets/
  const response = await fetch(URL + `/tickets/`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: ticket.title,
      description: ticket.description,
      category: ticket.category,
    }),
  });
  const newTicket = await response.json();
  if (response.ok) {
    return newTicket;
  } else {
    throw newTicket;
  }
}

async function getExpiredEstimates(authToken, tickets) {
  const response = await fetch('http://localhost:3002'+`/api/expired-estimate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    },
    body: JSON.stringify({ tickets: tickets })
  });
  const jsonResponse = await response.json();
  if (response.ok) {
    return jsonResponse;
  } else {
    throw jsonResponse;
  }
}

const API = {
  getTickets,
  getTicketBlocks,
  logIn,
  logOut,
  getUserInfo,
  getAuthToken,
  updateState,
  updateCategory,
  addAdditionalBlock,
  addTicket,
  getExpiredEstimates
};
export default API;
