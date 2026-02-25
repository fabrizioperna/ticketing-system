import { useState, useEffect } from "react";
import {
  Card,
  Row,
  Col,
  Button,
  Dropdown,
  DropdownButton,
  Spinner,
  Form,
  Alert,
} from "react-bootstrap";
import "../index.css";
import API from "../API.js";
import { useNavigate } from "react-router-dom";

function AddBlockTextArea({ ticket, setReload, handleError, handleSuccess }) {
  const [text, setText] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();

    if (text.trim() === "" || text.length > 500) {
      setErrorMsg("Text must be between 1 and 500 characters long.");
    } else {
      API.addAdditionalBlock(ticket.id, text)
        .then(() => {
          setReload(true);
          handleSuccess("The response has been added successfully.");
        })
        .catch((err) => {
          setText("");
          handleError(err);
        });
    }
  };

  const handleCancel = () => {
    setText("");
  };

  return (
    <>
      {errorMsg ? (
        <Alert
          className="mt-2"
          variant="danger"
          dismissible
          onClose={() => setErrorMsg("")}
        >
          {errorMsg}
        </Alert>
      ) : null}
      <Card className="mt-3">
        <Card.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group>
              <Form.Label>Add a response:</Form.Label>
              <Form.Control
                as="textarea"
                rows={5}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </Form.Group>
            <Button
              variant="warning"
              className="mx-1 mt-2"
              onClick={handleCancel}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              className="mx-1 mt-2 ml-2"
            >
              Add
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </>
  );
}

function Ticket({ ticket, user, loggedIn, setReload, estimate, handleError, handleSuccess }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [ticketInfo, setTicketInfo] = useState({ ticket: "", blocks: [] });

  const getTicketInfo = (id) => {
    API.getTicketBlocks(id)
      .then((response) => {
        if (response && response.ticket && Array.isArray(response.blocks)) {
          setTicketInfo({ ticket: response.ticket, blocks: response.blocks });
        } else {
          setTicketInfo({ ticket: "", blocks: [] });
        }
      })
      .catch((err) => {
        setTicketInfo({ ticket: "", blocks: [] });
        handleError(err);
      });
  };

  const changeState = (id, state) => {
    API.updateState(id, state)
      .then(() => {
        setReload(true);
        handleSuccess("State has been updated successfully.");
      })
      .catch((err) => handleError(err));
  };

  const handleDropdown = (id, newCategory) => {
    API.updateCategory(id, newCategory)
      .then(() => {
        setReload(true);
        handleSuccess("Category has been updated successfully.");
      })
      .catch((err) => handleError(err));
  };

  const expandTicket = () => {
    if (isExpanded) {
      setIsExpanded(false);
    } else {
      setIsExpanded(true);
      getTicketInfo(ticket.id);
    }
  };

  return (
    <Card className="mb-3">
      <Card.Header className="fs-4">
        <Row>
          <Col md={12}>
            <h3>{ticket.title}</h3>
          </Col>
        </Row>
        <Row>
        <Col md={3}>
            <span>
              <b>Owner:</b> {ticket.owner}
            </span>
          </Col>
          <Col md={4}>
            <span>
              <b>Date:</b> {ticket.timestamp}
            </span>
          </Col>
          {loggedIn ? (
            user.level === "admin" ? (
              <Col md={3}>
                <span>
                  <strong>Expired in:</strong>
                  {estimate !== "n/a" ? ` ${estimate} H` : " n/a"}
                </span>
              </Col>
            ) : (
              <Col md={3}></Col>
            )
          ) : (
            <Col md={3}></Col>
          )}
          <Col md={2}>
            {loggedIn && (
              <Button onClick={expandTicket}>
                {isExpanded ? (
                  <i className="bi bi-chevron-up"></i>
                ) : (
                  <i className="bi bi-chevron-down"></i>
                )}
              </Button>
            )}
          </Col>
          </Row>
          <Row className="mt-3">
          <Col md={4}>
            <span style={{ display: "flex", alignItems: "center" }}>
              <b>Category:</b> {ticket.category}
              {loggedIn && user.level === "admin" && (
                <DropdownButton
                  id={`dropdown-button-drop-${ticket.id}`}
                  variant="outline-secondary"
                  title={<i className="bi bi-pencil-square"></i>}
                  className="mx-1"
                >
                  {ticket.category == "inquiry" ? (
                    ""
                  ) : (
                    <Dropdown.Item
                      onClick={() => handleDropdown(ticket.id, "inquiry")}
                    >
                      Inquiry
                    </Dropdown.Item>
                  )}

                  {ticket.category == "maintenance" ? (
                    ""
                  ) : (
                    <Dropdown.Item
                      onClick={() => handleDropdown(ticket.id, "maintenance")}
                    >
                      Maintenance
                    </Dropdown.Item>
                  )}

                  {ticket.category == "new feature" ? (
                    ""
                  ) : (
                    <Dropdown.Item
                      onClick={() => handleDropdown(ticket.id, "new feature")}
                    >
                      New feature
                    </Dropdown.Item>
                  )}

                  {ticket.category == "administrative" ? (
                    ""
                  ) : (
                    <Dropdown.Item
                      onClick={() =>
                        handleDropdown(ticket.id, "administrative")
                      }
                    >
                      Administrative
                    </Dropdown.Item>
                  )}

                  {ticket.category == "payment" ? (
                    ""
                  ) : (
                    <Dropdown.Item
                      onClick={() => handleDropdown(ticket.id, "payment")}
                    >
                      Payment
                    </Dropdown.Item>
                  )}
                </DropdownButton>
              )}
            </span>
          </Col>
          </Row>
          <Row className="mt-3">
          <Col md={3}>
            <b>State:</b> {ticket.state}
            <span >
              {loggedIn &&
                (user.level == "admin" ? (
                  <Button
                    className="mx-1"
                    variant="danger"
                    onClick={() => changeState(ticket.id, ticket.state)}
                  >
                    <i className="bi bi-pencil-square"></i>
                  </Button>
                ) : ticket.state == "open" ? (
                  ticket.ownerId == user.id ? (
                    <Button
                      className="mx-1"
                      variant="danger"
                      onClick={() => changeState(ticket.id, ticket.state)}
                    >
                      <i className="bi bi-pencil-square"></i>
                    </Button>
                  ) : (
                    ""
                  )
                ) : (
                  ""
                ))}
            </span>
            </Col>
        </Row>
      </Card.Header>
      {isExpanded && (
        <Card.Body>
          <Card>
            <Card.Body>
              <Row>
                <Col md={12}>
                  <Card.Text>
                    <strong>Description:</strong>
                  </Card.Text>
                  <Card.Text>
                  {ticketInfo.ticket.split("\n").map((item, index) => (
                  <span key={index}>
                    {item}
                    <br />
                  </span>
                ))}
                  </Card.Text>
                </Col>
              </Row>
            </Card.Body>
          </Card>
          {Array.isArray(ticketInfo.blocks) && ticketInfo.blocks.length > 0
            ? ticketInfo.blocks.map((block) => (
                <Card key={block.id} className="mt-3">
                  <Card.Body>
                    <Row>
                      <Col md={12}>
                        <Card.Text>
                          <span style={{ marginRight: "35px" }}>
                            <strong>Author:</strong> {block.owner}
                          </span>
                          <span>
                            <strong>Timestamp:</strong> {block.timestamp}
                          </span>
                        </Card.Text>
                        <Card.Text>
                        {block.text.split("\n").map((item, index) => (
                        <span key={index}>
                          {item}
                          <br />
                        </span>
                      ))}
                        </Card.Text>
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>
              ))
            : ""}
          {ticket.state == "open" ? (
            <AddBlockTextArea
              ticket={ticket}
              setReload={setReload}
              handleError={handleError}
              handleSuccess={handleSuccess}
            />
          ) : (
            ""
          )}
        </Card.Body>
      )}
    </Card>
  );
}

function TicketList({
  initialLoading,
  ticketList,
  user,
  loggedIn,
  setReload,
  authToken,
  loadInfo,
  externalInfo,
  handleError,
  handleSuccess,
  reload,
}) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!reload && authToken && user.level == "admin") {
      loadInfo(authToken, ticketList);
    }
  }, [authToken, reload]);

  return (
    <Row className="justify-content-center mt-4">
      {initialLoading ? (
        <Spinner className="m-2" />
      ) : (
        <Col md={8}>
          {loggedIn && (
            <div className="mb-3">
              <Button variant="primary" onClick={() => navigate("/add")}>
                Add Ticket
              </Button>
            </div>
          )}
          {ticketList.map((ticket) => (
            <Ticket
              key={ticket.id}
              ticket={ticket}
              user={user}
              loggedIn={loggedIn}
              setReload={setReload}
              estimate={
                externalInfo !== undefined
                  ? externalInfo.find((item) => item.id === ticket.id)
                      ?.estimate || "n/a"
                  : "n/a"
              }
              handleError={handleError}
              handleSuccess={handleSuccess}
            />
          ))}
        </Col>
      )}
    </Row>
  );
}

export default TicketList;
