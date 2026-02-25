# Ticketing System – React SPA

Full-stack web application for managing support tickets with role-based access control and state management. The system allows authenticated users to create tickets, manage their state, and add additional text blocks, while administrators can modify ticket categories and access advanced features such as expired estimates. The project includes:
- React Single Page Application
- RESTful API server
- JWT-based authentication
- SQLite database

## React Client Application Routes

- Route `/`: Acts as the home page of the application, shows the list of all tickets. Authenticated users can reach the add route (`/add`) by means of a button. Basic authenticated users can change the state of their tickets while admin users can change the state and the category of any ticket. Authenticated users can expand a ticket to read its description and the additional blocks of text. When a ticket is expanded they can add a new block to it. Admin users can also see an expired estimate for all the tickets.    
- Route `/login`: Login form, allows users to login. After a successful login, the user is redirected to the main route ("/").
- Route `/add`: Form that allows authenticated users to create a new ticket. Before the submit a confirmation page is shown. After successfully adding a ticket, the user is redirected to the index route.
- Route `*`: Page for nonexisting URLs (_Not Found_ page) that redirects to the home page.

## API Server

* **GET `/api/tickets`**: Get all the tickets as a JSON list without the initial block of text.
  - **Response body**: JSON object with the list of tickets, or description of the error(s):
    ```
    [ {
        "id": 5,
        "ownerId": 3,
        "title": "Payment 1",
        "state": "open",
        "category": "payment",
        "timestamp": "2024-06-15 13:20:15",
        "owner": "Alice"
    }, ... ]
    ```
    
  - Codes: `200 OK`, `404 Not Found`, `500 Internal Server Error`.

* **GET `/api/tickets/:id`**: Get a ticket given its id,including its description, and all the additional blocks related to it.
  - **Response body**: JSON object with the ticket info and the list of additional blocks, or description of the error(s):
    ```
    {
      "ticket": {
      "id": 1,
      "state": "open",
      "title": "Inquiry 1",
      "description": "This is\nthe description\nof the ticket Inquiry 1.",
      "category": "inquiry",
      "timestamp": "2024-06-11 12:30:21",
      "owner": "Fabrizio"
      },
      "blocks": [
          {
              "id": 1,
              "text": "First response test\nfor the inquiry ticket.",
              "timestamp": "2024-06-11 13:35:48",
              "author": "Fabrizio"
          }, ... ]
    }
    ```
  - Codes: `200 OK`, `404 Not Found`, `401 Unauthorized`, `422 Unprocessable Entity`, `500 Internal Server Error`.

* **POST `/api/tickets`** : Create a new ticket. Owner, state and timestamp are set by the server.
  - **Request**: JSON object with:  
  _title_ (ticket's title),  
  _description_ (ticket's description),   
  _category_ (ticket's category),      

    ```
    {
      "title":"Payment 3",
      "description":"Description test",
      "category":"payment"
    }
    ```
  - **Response body**: JSON object with the new ticket created on success, or description of the error(s):

    ```
    {
      "id": 9,
      "state": "open",
      "title": "Payment 3",
      "description": "Description test",
      "category": "payment",
      "timestamp": "2024-06-28 15:57:46",
      "owner": "Fabrizio"
    }
    ```
  - Codes: `200 OK`, `401 Unauthorized`, `422 Unprocessable Entity`, `500 Internal Server Error`.

* **POST `/api/tickets/:id`** : Add a new additional block of text related to the ticket identified by the id. Author and timestamp are set by the server.
  - **Request**: JSON object with:  
  _id_ (ticket's id),  
  _text_ (block's text),        

    ```
    { 
      "id": 1,
      "text":"Response test"
    }
    ```
  - **Response body**: JSON object with the new additional block created on success, or description of the error(s):

    ```
    {
      "id": 9,
      "authorId": 1,
      "ticketId": 1,
      "text": "Response test",
      "timestamp": "2024-06-28 16:01:04"
    }
    ```
  - Codes: `200 OK`, `401 Unauthorized`, `422 Unprocessable Entity`, `500 Internal Server Error`.

* **PUT `/api/tickets/:id/category`** : Change the category of the ticket identified by the id. 
  - **Request**: JSON object with:  
  _id_ (ticket's id),  
  _state_ (new state for the ticket),       

    ```
    {
      "id": 1,
      "category": "payment"
    }
    ```
  - **Response body**: JSON object with the number of changes(0 or 1) on success, or description of the error(s):

    ```
    {
      "changes": 1
    }
    
    ```
  - Codes: `200 OK`, `401 Unauthorized`, `404 Not Found`, `422 Unprocessable Entity`, `500 Internal Server Error`.


* **PUT `/api/tickets/:id/state`** : Change the state of the ticket identified by the id. 
  - **Request**: JSON object with:  
  _id_ (ticket's id),  
  _state_ (new state for the ticket),       

    ```
    {
      "id": 2,
      "state": "open"
    }
    ```
  - **Response body**: JSON object with the number of changes(0 or 1) on success, or description of the error(s):

    ```
    {
      "changes": 1
    }
    ```
  - Codes: `200 OK`, `401 Unauthorized`, `404 Not Found`, `422 Unprocessable Entity`, `500 Internal Server Error`.


* **GET `/api/auth-token`**: Returns an auth token to the logged in user.
  - **Response body**: JSON object with token
  - **Token payload**: level(basic or admin)
    ```
    { level: "admin" }
    ```
  - Codes: `200 OK`, `401 Unauthorized`.

  ### Authentication APIs

  * **POST `/api/sessions`**: Authenticate and login the user.
    - **Request**: JSON object with _username_ equal to email:   
      ```
      {
        "username": "fabrizio@test.com",
        "password": "pwd"
      }
      ```
    - **Response body**: JSON object with the user's info or a description of the errors:   
      ```
      {
        "id": 1,
        "username": "fabrizio@test.com",
        "name": "Fabrizio",
        "level": "admin"
      }
      ```
    - Codes: `200 OK`, `401 Unauthorized` (incorrect email and/or password).


  * **DELETE `/api/session/current`**: Logout the user.
    - Codes: `200 OK`.

  * **GET `/api/sessions/current`**: Get info on the logged in user.
    - **Response body**: JSON object with the same info as in login:   
      ```
      {
        "id": 1,
        "username": "fabrizio@test.com",
        "name": "Fabrizio",
        "level": "admin"
      }
      ```
    - Codes: `200 OK`, `401 Unauthorized`.

## API Server2

* **POST `/api/expired-estimate`** : Returns the expired estimate for the requested tickets. 
  - **Request Headers**: JWT token with level
  - **Request**: JSON object with a list of tickets 
    ```
    {"tickets":
      [ 
        {"id":5,
         "ownerId":3,
         "title":"Payment 1",
         "state":"open",
         "category":"payment",
         "owner":"Alice",
         "timestamp":"2024-06-15 13:20:15"},
      ... ]}
    ```
  - **Response body**: JSON object with the list of estimates for the tickets
    ```
    [
      {"id":5,"estimate":275},
      {"id":4,"estimate":449},
      ... ]
    ```
  - Codes: `200 OK`, `401 Unauthorized`, `422 Unprocessable Entity`.


## Database Tables

- Table `users`: _autogenerated_id_, _email_, _name_, _salt_, _hash_, _level_.   
  _level_: type of user, can assume a value in [admin, basic].
- Table `tickets`: _autogenerated_id_, _ownerId_, _description_, _title_, _state_, _category_, _timestamp_.   
  _state_: actual state of the ticket, can assume a value in [open, closed].  
  _category_: category of the ticket, can assume value in ['inquiry','maintenance','new feature', 'administrative', 'payment'].  
- Table `blocks`: _autogenerated_id_, _authorId_, _ticketId_, _text_, _timestamp_.

## Main React Components

- **`App`** (in `App.jsx`): It is the main component of the application, containing most of the states and functions passed as props to child components.

- **`Layout`** (in `Layout.jsx`): Acts as the main layout component for the application. Organizes the application structure with a header and a main content area (`Outlet`).

- **`MyHeader`** (in `MyHeader.jsx`): Provides navigation and user interaction elements to perform login/logout at the top of the application. It displays user-specific information when logged in, and displays error and success message for user feedback.

- **`LoginForm`** (in `AuthComponents.jsx`): Provides a login interface using Bootstrap components. Validates email and password inputs. On successful login, it redirects to the homepage. Displays error alerts if the login fails or if there are errors in the form. Includes a cancel button that navigates back to the homepage.

- **`TicketForm`** (in `FormRoute.jsx`): Allows authenticated users to create tickets with a title, description, and category. Implements client-side validation and displays errors as alerts. Includes a confirmation page to review details before submission, including the expired estimate of the ticket. After the submission the user is redirected to the index route.

- **`FormRoute`** (in `FormRoute.jsx`): Represents the route (`/add`). Acts as a wrapper for the `TicketForm` component, organizing layout with Bootstrap's grid system. Passes necessary props for ticket creation and management.

- **`Ticket`** (in `TicketList.jsx`): When collapsed it shows title, author, category, state and creation timestamp. Authenticated users can expand the ticket to read its description and related additional text blocks. When expanding the ticket, they can also add a new response. Basic authenticated users can change the state of the tickets they own. Admin users can change both the state and category of any ticket. Admin users can also view an estimated ticket deadline. 

- **`TicketList`** (in `TicketList.jsx`): Represents the route (`/`). Manages the display of the tickets' list. It includes a button that redirect to the form to add a new ticket.

- **`AddBlockTextArea`** (in `TicketList.jsx`): Enables users to create a new additional block for a specific ticket. It manages form input for text submission, validation, error handling, and success handling. It resides as the last element in the list when a ticket is expanded.



![Screenshot](./img/screenshot.png)
![Screenshot](./img/screenshot2.png)

## Users Credentials

| email | password | name | level |
|-------|----------|------|-------------|
| fabrizio@test.com | pwd | Fabrizio| admin |
| enrico@test.com | pwd | Enrico| admin |
| alice@test.com | pwd | Alice| basic |
| bob@test.com | pwd | Bob | basic |
| kim@test.com | pwd | Kim | basic |

