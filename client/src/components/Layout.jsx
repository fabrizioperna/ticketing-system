import { Col, Container, Row } from 'react-bootstrap';
import { Outlet } from 'react-router-dom'; 
import MyHeader from './MyHeader.jsx';

function Layout({user, loggedIn, logout, errorMsg, setErrorMsg, successMsg, setSuccessMsg }) {
  return (
    <Container fluid>
      <Row>
        <Col>
          <MyHeader
            user={user}
            loggedIn={loggedIn}
            logout={logout}
            errorMsg={errorMsg}
            setErrorMsg={setErrorMsg}
            successMsg={successMsg} 
            setSuccessMsg={setSuccessMsg}
          />
        </Col>
      </Row>
      <Outlet />
    </Container>
  );
}

export default Layout;