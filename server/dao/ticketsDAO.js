"use strict";
/* Data Access Object (DAO) module for accessing tickets and additional blocks */

const db = require("../db");
const dayjs = require("dayjs");

// get all tickets without information about the description

exports.getTicketsList = () => {
  return new Promise((resolve, reject) => {
    const sql =
      `SELECT 
        tickets.id, 
        tickets.ownerId,
        tickets.title,
        tickets.state, 
        tickets.category, 
        tickets.timestamp, 
        users.name AS owner 
        FROM tickets JOIN users ON tickets.ownerId = users.id`;
    db.all(sql, [], (err, rows) => {
      if (err) {
        reject(err);
        return;
      } 
      if(rows.length == 0){
        resolve({ error: "There aren't tickets to visualize."});
      } 
      const tickets = rows.map((row) => ({
        id: row.id,
        ownerId: row.ownerId,
        title: row.title,
        state: row.state,
        category: row.category,
        timestamp: dayjs(row.timestamp).format("YYYY-MM-DD HH:mm:ss"),
        owner: row.owner,
      }));
      resolve(tickets);
    });
  });
};

//get the ticket with related information identified by {id}

exports.getTicketById= (id) => {
  return new Promise((resolve, reject) => {
    const sql =
      `SELECT 
        tickets.id, 
        tickets.title,
        tickets.description, 
        tickets.state, 
        tickets.category, 
        tickets.timestamp, 
        users.name AS owner 
        FROM tickets JOIN users ON tickets.ownerId = users.id 
        WHERE tickets.id = ?`;
    db.get(sql, [id], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      if (row == undefined) {
        resolve({ error: "Ticket not found." });
      } else {
        const ticket = {
          id: row.id,
          state: row.state,
          title: row.title,
          description: row.description,
          category: row.category,
          timestamp: dayjs(row.timestamp).format("YYYY-MM-DD HH:mm:ss"),
          owner: row.owner,
        };
        resolve(ticket);
      }
    });
  });
};

//get the additional blocks related to a ticket identified by {id}

exports.getTicketAdditionalBlocks = (id) => {
  return new Promise((resolve, reject) => {
    const sql =
      `SELECT 
        blocks.id, 
        blocks.text, 
        blocks.timestamp, 
        users.name AS author 
        FROM blocks JOIN users ON blocks.authorId = users.id 
        JOIN tickets ON blocks.ticketId = tickets.id 
        WHERE tickets.id = ?`;
    db.all(sql, [id], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      if (rows.length === 0) {
        resolve({ error: "Additional blocks not found" });
      } else {
        const blocks = rows.map((row) => ({
          id: row.id,
          text: row.text,
          timestamp: dayjs(row.timestamp).format("YYYY-MM-DD HH:mm:ss"),
          author: row.author,
        }));
        resolve(blocks);
      }
    });
  });
};

//get the block with related information identified by {id}

exports.getBlockById= (id) => {
  return new Promise((resolve, reject) => {
    const sql =
    `SELECT 
      blocks.id, 
      blocks.authorId, 
      blocks.ticketId, 
      blocks.text, 
      blocks.timestamp, 
      users.name AS author 
      FROM blocks JOIN users ON blocks.authorId = users.id 
      WHERE blocks.id = ?`;
    db.get(sql, [id], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      if (row == undefined) {
        resolve({ error: "Additional block not found." });
      } else {
        const block = {
          id: row.id,
          authorId: row.authorId,
          ticketId: row.ticketId,
          text: row.text,
          timestamp: dayjs(row.timestamp).format("YYYY-MM-DD HH:mm:ss"),
          owner: row.owner,
        };
        resolve(block);
      }
    });
  });
};

// add a new additional block, return the newly created object, re-read from DB

exports.createAdditionalBlock = (block) => {
  return new Promise((resolve, reject) => {
    const sql = 
    `INSERT INTO 
      blocks(authorId, ticketId, text, timestamp) 
      VALUES(?, ?, ?, DATETIME(?))`;
    db.run(sql, [block.authorId, block.ticketId, block.text, block.timestamp], function (err) {
      if (err) {
        reject(err);
        return;
      }
      resolve(exports.getBlockById(this.lastID));
    });
  });
};

// // add a new ticket, return the newly created object, re-read from DB

exports.createTicket = (ticket) => {
  return new Promise((resolve, reject) => {
    const sql = 
      `INSERT INTO 
        tickets(ownerId, title, description, state, category, timestamp) 
        VALUES(?, ?, ?, ?, ?, DATETIME(?))`;
    db.run(sql, [ticket.ownerId, ticket.title, ticket.description, ticket.state, ticket.category, ticket.timestamp], function (err) {
      if (err) {
        reject(err);
        return;
      }
      resolve(exports.getTicketById(this.lastID));
    });
  });
};

// This function updates the tickets' category given its id.

exports.updateCategory = (id, level, newCategory) => {
  return new Promise((resolve, reject) => {
    if(level != "admin"){
      resolve({error: "Not authorized"});
      return;
    }
    const sql = 'UPDATE tickets SET category = ? WHERE id = ?';
    db.run(sql, [newCategory, id], function (err) {
      if (err) {
        reject(err);
      } else if (this.changes !== 1) {
        resolve({ error: 'Ticket not found.' });
      } else {
        resolve({"changes": this.changes});
      }
    });
  });
};

// This function updates the ticket's state given its id.

exports.updateState = (id, ownerId, newState, level) => {
  return new Promise((resolve, reject) => {
    let params;
    let sql;
    if(level === "admin") {
      sql = 'UPDATE tickets SET state = ? WHERE id = ?';
      params = [newState, id];
    } else {
      sql = 'UPDATE tickets SET state = ? WHERE id = ? and ownerId = ?';
      params = [newState, id, ownerId];
    }
    db.run(sql, params, function (err) {
      if (err) {
        reject(err);
      }
      if (this.changes !== 1) {
        resolve({ error: 'You cannot modify the ticket of another user!' });
      } else {
        resolve({"changes": this.changes});
      }
    });
  });
};
