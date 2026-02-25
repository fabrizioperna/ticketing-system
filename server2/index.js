"use strict";

const express = require("express");
const morgan = require("morgan");
const cors = require("cors");
const { check, validationResult } = require("express-validator");
const { expressjwt: jwt } = require("express-jwt");

const jwtSecret =
  "WHCB6zl2fqGy13O/lVE9hVVAxBrnzrDd9Sv7roRU7BeANT733MOYEqvgXVYJIJAix7kuPBAX9Lhi9M1mzKosPw==";

const app = new express();
const port = 3002;

const corsOptions = {
  origin: "http://localhost:5173",
  credentials: true,
};

app.use(cors(corsOptions));
app.use(morgan("dev"));
app.use(express.json())


app.use(
  jwt({
    secret: jwtSecret,
    algorithms: ["HS256"],
  })
);

app.use(function (err, req, res, next) {
  console.log("DEBUG: error handling function executed");
  if (err.name === "UnauthorizedError") {
    res
      .status(401)
      .json({
        errors: [
          { param: "Server", msg: "Authorization error", path: err.code },
        ],
      });
  } else {
    next();
  }
});

const computeExpiredEstimate = (title, category) => {
  let randomNumber = Math.floor(Math.random() * 240) + 1;
  return (title+category).split(' ').join('').length * 10 + randomNumber;  
};

// POST /api/expired-estimate
app.post('/api/expired-estimate', [
  check('tickets').isArray().notEmpty().withMessage("The array of tickets cannot be empty."),
  check('tickets.*.title').isString().notEmpty().withMessage("Each elements must contain a non empty title."),
  check('tickets.*.category').isIn(['inquiry', 'maintenance', 'new feature', 'administrative', 'payment']).withMessage("Each elements must contain a non empty category which must be of: inquiry, maintenance, new feature, administrative, payment."),
], (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty())
    return res.status(422).json(errors);
  const authAccessLevel = req.auth.level;
  const tickets = req.body.tickets;

  let estimates = tickets.map(ticket => {
    const estimate = computeExpiredEstimate(ticket.title, ticket.category);
    if (authAccessLevel === 'admin') {
      return { id: ticket.id, estimate: estimate };
    } else if (authAccessLevel === 'basic') {
      return { id: ticket.id, estimate: Math.round(estimate / 24) };
    }
  });

  res.json(estimates);
});

// activate the server
app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
});
