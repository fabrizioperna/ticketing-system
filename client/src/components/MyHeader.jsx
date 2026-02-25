import { Navbar, Button, Alert, Row, Col, Container } from 'react-bootstrap';
import { Link } from 'react-router-dom'; 

function MyHeader({ user, loggedIn, logout, errorMsg, setErrorMsg, successMsg, setSuccessMsg }) {
  return (
    <>
      <Navbar bg="primary" variant="dark">
        <Container fluid className="d-flex justify-content-between">
          <Navbar.Brand className="d-flex align-items-center">
            <i className="bi bi-ticket-detailed fs-3 me-2" />
            <span className="fs-4">Ticketing System</span>
          </Navbar.Brand>
          <div className="d-flex align-items-center">
            {loggedIn ? (
              <>
                <Navbar.Text className="fs-4 text-white me-3">
                  {"Welcome back " + user.name}
                </Navbar.Text>
                <Link to="/">
                  <Button variant="danger" onClick={logout}>
                    Logout
                  </Button>
                </Link>
              </>
            ) : (
              <Link to="/login">
                <Button variant="warning">
                  Login
                </Button>
              </Link>
            )}
          </div>
        </Container>
      </Navbar>
      {errorMsg && (
        <Container>
          <Row className="mt-2">
            <Col>
              <Alert
                variant="danger"
                className='fs-5'
                dismissible
                onClose={() => setErrorMsg('')}
              >
                {errorMsg}
              </Alert>
            </Col>
          </Row>
        </Container>
      )}
      {successMsg && (
        <Container>
          <Row className="mt-2">
            <Col>
              <Alert
                variant="success"
                className='fs-5'
                dismissible
                onClose={() => setSuccessMsg('')}
              >
                {successMsg}
              </Alert>
            </Col>
          </Row>
        </Container>
      )}
    </>
  );
}

export default MyHeader;


