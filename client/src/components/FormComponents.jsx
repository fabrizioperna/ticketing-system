import { useState, useEffect } from "react";
import { Button, Form, Alert, Row, Col } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import API from "../API";
import "../index.css";

function TicketForm({user, setReload, authToken, loadInfo, externalInfo, handleError, handleSuccess}) {
  const navigate = useNavigate();
  
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [isConfirmationPage, setIsConfirmationPage] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (authToken && isConfirmationPage ) {
      loadInfo(authToken, [{"title":title, "category":category}]);
    }
  }, [authToken, isConfirmationPage]);

  function handleSubmit() {
    const ticket = {
      title: title,
      description: description,
      category: category,
    };

    API.addTicket(ticket)
      .then(() => {
        setReload(true);
        navigate("/");
        handleSuccess("The ticket has been added successfully.");
      })
      .catch((err) => {
        handleError(err);
        setIsConfirmationPage(false);
      });
  }

  function handleConfirm(event) {
    event.preventDefault();

    if (title.trim() === "" || title.length > 200) {
      setErrorMsg("Title must be between 1 and 200 characters long.");
      setIsConfirmationPage(false);
    } else if (description.trim() === "" || description.length > 500) {
      setErrorMsg("Description must be between 1 and 500 characters long.");
      setIsConfirmationPage(false);
    } else if (!["inquiry", "maintenance", "new feature", "administrative", "payment"].includes(category)) {
      setErrorMsg("Category must be one of: inquiry, maintenance, new feature, administrative, payment.");
      setIsConfirmationPage(false);
    } else {
      setIsConfirmationPage(true);
    }
  }

  return (
    <>
      {errorMsg ? (
        <Alert variant="danger" className="mt-3" dismissible onClose={() => setErrorMsg("")}>
          {errorMsg}
        </Alert>
      ) : null}
      <Form onSubmit={handleConfirm} className="mt-3">
        {/* Confirmation page */}
        {isConfirmationPage ? (
          <Row className="justify-content-center confirmation-page">
            <Col md={8} className="text-center">
              <h1>
                <strong>Confirm your Ticket</strong>
              </h1>
              <p>
                <strong>Title:</strong> {title}
              </p>
              <div>
                <p><strong>Description:</strong>{' '}</p>
                {description.split("\n").map((item, index) => (
                  <span key={index}>
                    {item}
                    <br />
                  </span>
                ))}
              </div>
              <p>
                <strong>Category:</strong> {category}
              </p>
              <p>
                <strong>Expired estimate: </strong>{externalInfo !== undefined && externalInfo[0] !== undefined ? externalInfo[0]["estimate"] : "n/a"}
                {user.level == "admin" ? <span> hours</span> :<span> days</span>}   
              </p>
              <div className="my-2">
                <Button variant="primary" className='me-2' onClick={handleSubmit}>
                  Submit
                </Button>
                <Button
                  variant="warning"
                  className="ms-2"
                  onClick={() => setIsConfirmationPage(false)}
                >
                  Back
                </Button>
              </div>
            </Col>
          </Row>
        ) : (
          <>
          {/* Form  */}
            <Form.Group>
              <Form.Label>Title</Form.Label>
              <Form.Control
                type="text"
                name="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Form.Group>

            <Form.Group>
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={5}
                name="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </Form.Group>

            <Form.Group>
              <Form.Label>Category</Form.Label>
              <Form.Select
                name="category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">Select a category</option>
                <option value="inquiry">Inquiry</option>
                <option value="maintenance">Maintenance</option>
                <option value="new feature">New feature</option>
                <option value="administrative">Administrative</option>
                <option value="payment">Payment</option>
              </Form.Select>
            </Form.Group>

            <div className="my-2">
              <Button type="submit" variant="primary" className="me-2">
                Confirm
              </Button>
              <Button variant="warning" className="ms-2" onClick={() => navigate("/")}>
                Cancel
              </Button>
            </div>
          </>
        )}
      </Form>
    </>
  );
}

function FormRoute({user, setReload, authToken, loadInfo, externalInfo, handleError, handleSuccess}) {
  return (
    <Row className="justify-content-center">
      <Col md={8}>
        <TicketForm user={user} setReload={setReload} authToken={authToken} loadInfo={loadInfo} externalInfo={externalInfo} handleError={handleError} handleSuccess={handleSuccess}/>
      </Col>
    </Row>
  );
}

export { FormRoute };
