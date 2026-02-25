import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import { useEffect, useState } from "react";
import { Container } from "react-bootstrap";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
} from "react-router-dom";
import API from "./API.js";
import { LoginForm } from "./components/AuthComponents.jsx";
import Layout from "./components/Layout.jsx";
import TicketList from "./components/TicketList.jsx";
import { FormRoute } from "./components/FormComponents.jsx";

function DefaultRoute() {
  return (
    <Container fluid>
      <p className="my-2">No data here: This is not a valid page!</p>
      <Link to="/">Please go back to main page</Link>
    </Container>
  );
}

function App() {
  const [tickets, setTickets] = useState([]);
  const [reload, setReload] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [user, setUser] = useState(undefined);
  const [loggedIn, setLoggedIn] = useState(false);
  const [authToken, setAuthToken] = useState(null);
  const [externalInfo, setExternalInfo] = useState([]);

  function handleError(err) {
    let errMsg = 'Unkwnown error';
    if (err.errors) {
      const firstErrorKey = Object.keys(err.errors)[0];
      errMsg = err.errors[firstErrorKey];
    } else {
      if (err.error) {
        errMsg = err.error;
      }
    }
    setErrorMsg(errMsg);
    setTimeout(()=>setErrorMsg(""), 3000);
  }

  function handleSuccess(msg) {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  }

  const renewToken = () => {
    API.getAuthToken()
      .then((resp) => setAuthToken(resp.token))
      .catch(() => {});
  };

  useEffect(() => {
    if (reload) {
      setInitialLoading(true);
      API.getTickets()
        .then((ticketList) => {
          setTickets(ticketList);
          setReload(false);
          setInitialLoading(false);
        })
        .catch((err) => handleError(err));
    }
  }, [reload]);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await API.getUserInfo();
        setLoggedIn(true);
        setUser(user);
        renewToken();
      } catch (err) {}
    };
    checkAuth();
  }, []);

  const logout = async () => {
    await API.logOut();
    setLoggedIn(false);
    setUser(undefined);
    setReload(true);
    setAuthToken("");
    setExternalInfo([]);
  };

  const loginSuccessful = (user) => {
    setUser(user);
    setLoggedIn(true);
    setReload(true);
    API.getAuthToken()
      .then((resp) => setAuthToken(resp.token))
      .catch(() => {});
  };

  const loadInfo = (authToken,ticketsArray) => {
    API.getExpiredEstimates(authToken, ticketsArray)
      .then((res) => setExternalInfo(res))
      .catch(() => {
        setExternalInfo([]);
        renewToken();
      });
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<Layout user={user} loggedIn={loggedIn} logout={logout} errorMsg={errorMsg} setErrorMsg={setErrorMsg} successMsg={successMsg} setSuccessMsg={setSuccessMsg}/>}
        >
          <Route
            index
            element={
              <TicketList
                initialLoading={initialLoading}
                ticketList={tickets}
                user={user}
                loggedIn={loggedIn}
                setReload={setReload}
                authToken={authToken}
                loadInfo={loadInfo}
                externalInfo={externalInfo}
                handleError={handleError}
                handleSuccess={handleSuccess}
                reload={reload}
              />
            }
          />
          <Route
            path="/add"
            element={
              <FormRoute
                user={user}
                setReload={setReload}
                authToken={authToken}
                renewToken={renewToken}
                loadInfo={loadInfo}
                externalInfo={externalInfo}
                handleError={handleError}
                handleSuccess={handleSuccess}
              />
            }
          />
        </Route>
        <Route
          path="/login"
          element={
            loggedIn ? (
              <Navigate replace to="/" />
            ) : (
              <LoginForm loginSuccessful={loginSuccessful} />
            )
          }
        />
        <Route path="/*" element={<DefaultRoute />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
