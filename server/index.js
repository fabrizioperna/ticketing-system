"use strict";

const crypto = require("crypto");
const express = require("express");
const morgan = require("morgan");
const { check, validationResult } = require("express-validator");
const cors = require("cors");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const dayjs = require("dayjs");
const createDOMPurify = require("dompurify");
const { JSDOM } = require("jsdom");
const window = new JSDOM("").window;
const DOMPurify = createDOMPurify(window);
const ticketDao = require("./dao/ticketsDAO");
const userDao = require("./dao/usersDAO");
const jsonwebtoken = require("jsonwebtoken");
const jwtSecret =
  "WHCB6zl2fqGy13O/lVE9hVVAxBrnzrDd9Sv7roRU7BeANT733MOYEqvgXVYJIJAix7kuPBAX9Lhi9M1mzKosPw==";
const expireTime = 60;

const port = 3001;
const app = new express();
app.use(morgan("dev"));
app.use(express.json());

const corsOptions = {
  origin: "http://localhost:5173",
  credentials: true,
};
app.use(cors(corsOptions));

const errorFormatter = ({ location, msg, param, value, nestedErrors }) => {
  return `${msg}`;
};

passport.use(
  new LocalStrategy(async function verify(username, password, callback) {
    const user = await userDao.getUser(username, password);
    if (!user) return callback(null, false, "Incorrect username or password");

    return callback(null, user);
  })
);

// Serializing in the session the user object given from LocalStrategy(verify).
passport.serializeUser(function (user, callback) {
  callback(null, user);
});

// Starting from the data in the session, we extract the current (logged-in) user.
passport.deserializeUser(function (user, callback) {
  return callback(null, user);
});

/** Creating the session */
const session = require("express-session");
const sessionSecret = crypto.randomBytes(32).toString("hex");

app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: app.get("env") === "production" ? true : false,
    },
  })
);

app.use(passport.authenticate("session"));

const isLoggedIn = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  return res.status(401).json({ error: "Not authorized" });
};

const sortByTimestamp = (list, sortOrder = "d") => {
  const sortedList = [...list];

  sortedList.sort((a, b) => {
    const dateA = dayjs(a.timestamp, "YYYY-MM-DD HH:mm:ss");
    const dateB = dayjs(b.timestamp, "YYYY-MM-DD HH:mm:ss");

    if (sortOrder === "a") {
      return dateA.isBefore(dateB) ? -1 : dateA.isAfter(dateB) ? 1 : 0;
    } else if (sortOrder === "d") {
      return dateA.isBefore(dateB) ? 1 : dateA.isAfter(dateB) ? -1 : 0;
    }
  });

  return sortedList;
};

/*** Users APIs ***/

// POST /api/sessions
// This route is used for performing login.
app.post("/api/sessions", function (req, res, next) {
  passport.authenticate("local", (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      return res.status(401).json({ error: info });
    }
    req.login(user, (err) => {
      if (err) return next(err);
      return res.json(req.user);
    });
  })(req, res, next);
});

// GET /api/sessions/current
// This route checks whether the user is logged in or not.
app.get("/api/sessions/current", (req, res) => {
  if (req.isAuthenticated()) {
    res.status(200).json(req.user);
  } else res.status(401).json({ error: "Not authenticated" });
});

// DELETE /api/session/current
// This route is used for loggin out the current user.
app.delete("/api/sessions/current", (req, res) => {
  req.logout(() => {
    res.status(200).json({});
  });
});

//--------------------------------------------------------------------------------

// GET

// GET /api/tickets
// Get all the tickets as a JSON list without the idescription.

app.get("/api/tickets", async (req, res) => {
  try {
    const result = await ticketDao.getTicketsList();

    if (result.error) res.status(404).json(result);
    else {
      const sortedTicketList = sortByTimestamp(result);
      res.status(200).json(sortedTicketList);
    }
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/tickets/:id
// Get a ticket given its id,including its description, and all the additional blocks related to it.

app.get(
  "/api/tickets/:id",
  isLoggedIn,
  [check("id").isInt({ min: 1 })],
  async (req, res) => {
    const errors = validationResult(req).formatWith(errorFormatter);
    if (!errors.isEmpty()) {
      return res.status(422).json(errors.errors);
    }
    try {
      const ticket = await ticketDao.getTicketById(req.params.id);
      if (ticket.error) return res.status(404).json(ticket);

      const blocks = await ticketDao.getTicketAdditionalBlocks(req.params.id);

      if (blocks.error == "Additional blocks not found")
        return res.status(200).json({ ticket: ticket, blocks: 0 });

      const blockListSorted = sortByTimestamp(blocks, "a");
      return res.status(200).json({ ticket: ticket, blocks: blockListSorted });
    } catch (err) {
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// ----------------------------------------------------------------------
// POST

// POST /api/tickets/
// Add new ticket
app.post(
  "/api/tickets",
  isLoggedIn,
  [
    check("title")
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage("Title must be between 1 and 200 characters long."),
    check("description")
      .trim()
      .isLength({ min: 1, max: 500 })
      .withMessage("Description must be between 1 and 500 characters long."),
    check("category")
      .isIn([
        "inquiry",
        "maintenance",
        "new feature",
        "administrative",
        "payment",
      ])
      .withMessage(
        "Category must be one of: inquiry, maintenance, new feature, administrative, payment."
      ),
  ],
  async (req, res) => {
    const errors = validationResult(req).formatWith(errorFormatter);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.mapped() });
    }
    const ticket = {
      ownerId: req.user.id,
      title: DOMPurify.sanitize(req.body.title),
      description: DOMPurify.sanitize(req.body.description),
      state: "open",
      category: req.body.category,
      timestamp: dayjs().format("YYYY-MM-DD HH:mm:ss"),
    };

    try {
      const result = await ticketDao.createTicket(ticket);
      res.status(200).json(result);
    } catch (err) {
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// POST /api/tickets/:id
// Add a new additional block of text related to the ticket identified by the id.
app.post(
  "/api/tickets/:id",
  isLoggedIn,
  [
    check("id").isInt({ min: 1 }),
    check("text")
      .trim()
      .isLength({ min: 1, max: 500 })
      .withMessage("Text must be between 1 and 500 characters long."),
  ],
  async (req, res) => {
    const errors = validationResult(req).formatWith(errorFormatter);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.mapped() });
    } else if (req.body.id && req.body.id !== Number(req.params.id)) {
      return res.status(422).json({ error: "URL and body id mismatch" });
    }

    try {
      const ticket = await ticketDao.getTicketById(req.params.id);
      if (ticket.error) return res.status(404).json(ticket);

      const block = {
        authorId: req.user.id,
        ticketId: req.body.id,
        text: DOMPurify.sanitize(req.body.text),
        timestamp: dayjs().format("YYYY-MM-DD HH:mm:ss"),
      };

      const result = await ticketDao.createAdditionalBlock(block);
      res.status(200).json(result);

    } catch (err) {
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// ----------------------------------------------------------------------
//PUT

// PUT /api/tickets/:id/category
// Change the category of the ticket identified by the id.

app.put(
  "/api/tickets/:id/category",
  isLoggedIn,
  [
    check("category")
      .isIn([
        "inquiry",
        "maintenance",
        "new feature",
        "administrative",
        "payment",
      ])
      .withMessage(
        "Category must be one of: inquiry, maintenance, new feature, administrative, payment."
      ),
    check("id").isInt({ min: 1 }),
  ],
  async (req, res) => {
    const errors = validationResult(req).formatWith(errorFormatter);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.mapped() });
    } else if (req.body.id && req.body.id !== Number(req.params.id)) {
      return res.status(422).json({ error: "URL and body id mismatch" });
    }

    try {
      const ticket = await ticketDao.getTicketById(req.params.id);
      if (ticket.error) return res.status(404).json(ticket);

      if (ticket.category == req.body.category) {
        return res.status(200).json({ changes: 0 });
      }

      const numRowChanges = await ticketDao.updateCategory(
        req.params.id,
        req.user.level,
        req.body.category
      );
      res.status(200).json(numRowChanges);
    } catch (err) {
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// PUT /api/tickets/:id/state
// Change the state of the ticket identified by the id.

app.put(
  "/api/tickets/:id/state",
  isLoggedIn,
  [
    check("state")
      .isIn(["open", "closed"])
      .withMessage("State must be one of: open, closed."),
    check("id").isInt({ min: 1 }),
  ],
  async (req, res) => {
    const errors = validationResult(req).formatWith(errorFormatter);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.mapped() });
    } else if (req.body.id && req.body.id !== Number(req.params.id)) {
      return res.status(422).json({ error: "URL and body id mismatch" });
    }

    try {
      const ticket = await ticketDao.getTicketById(req.params.id);
      if (ticket.error) return res.status(404).json(ticket);

      if (ticket.state == req.body.state) {
        return res.status(200).json({ changes: 0 });
      }

      if (ticket.state == "closed" && req.user.level == "basic") {
        return res.status(401).json({ error: "Not authorized" });
      }
      const numRowChanges = await ticketDao.updateState(
        req.params.id,
        req.user.id,
        req.body.state,
        req.user.level
      );
      res.status(200).json(numRowChanges);
    } catch (err) {
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// ----------------------------------------------------------------------

// Token

// GET /api/auth-token
app.get("/api/auth-token", isLoggedIn, (req, res) => {
  let authLevel = req.user.level;
  const payloadToSign = { level: authLevel};
  const jwtToken = jsonwebtoken.sign(payloadToSign, jwtSecret, {
    expiresIn: expireTime,
  });

  res.json({ token: jwtToken });
});


app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
});
