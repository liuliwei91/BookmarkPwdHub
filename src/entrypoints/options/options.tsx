import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { Container, Form, Button, Col, Row, InputGroup, Tab, Tabs } from 'react-bootstrap';
import 'bootstrap/dist/css/bootstrap.min.css';
import './options.css'
import optionsStorage from '../../utils/optionsStorage'
import PasswordManagerTab from './PasswordManagerTab'

const Options: React.FC = () => {
    useEffect(() => {
        optionsStorage.syncForm('#formOptions');
    }, [])

    return (
        <Container fluid style={{maxWidth: '1200px', padding: '20px'}}>
            <Tabs defaultActiveKey="settings" id="options-tabs" className="mb-4" style={{fontSize: '16px'}}>
                <Tab eventKey="settings" title="设置">
                    <Form id='formOptions' name='formOptions'>
                        <Form.Group as={Row}>
                            <Form.Label column="sm" sm={3} lg={2} xs={3}>{browser.i18n.getMessage('githubToken')}</Form.Label>
                            <Col sm={9} lg={10} xs={9}>
                                <InputGroup size="sm">
                                    <Form.Control name="githubToken" type="text" placeholder="github token" size="sm" />
                                    <InputGroup.Append>
                                        <Button variant="outline-secondary" as="a" target="_blank" href="https://github.com/settings/tokens/new" size="sm">Get Token</Button>
                                    </InputGroup.Append>
                                </InputGroup>
                            </Col>
                        </Form.Group>

                        <Form.Group as={Row}>
                            <Form.Label column="sm" sm={3} lg={2} xs={3}>{browser.i18n.getMessage('gistID')}</Form.Label>
                            <Col sm={9} lg={10} xs={9}>
                                <Form.Control name="gistID" type="text" placeholder="gist ID" size="sm" />
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row}>
                            <Form.Label column="sm" sm={3} lg={2} xs={3}>{browser.i18n.getMessage('gistFileName')}</Form.Label>
                            <Col sm={9} lg={10} xs={9}>
                                <Form.Control name="gistFileName" type="text" placeholder="gist file name" size="sm" />
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row}>
                            <Form.Label column="sm" sm={3} lg={2} xs={3}>{browser.i18n.getMessage('enableNotifications')}</Form.Label>
                            <Col sm={9} lg={10} xs={9}>
                                <Form.Check
                                    id="enableNotify"
                                    name="enableNotify"
                                    type="switch"
                                />
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row}>
                            <Form.Label column="sm" sm={3} lg={2} xs={3}></Form.Label>
                            <Col sm={9} lg={10} xs={9}>
                                <a href="https://github.com/liuliwei91/BookmarkPwdHub" target="_blank">{browser.i18n.getMessage('help')}</a>
                            </Col>
                        </Form.Group>
                    </Form>
                </Tab>
                <Tab eventKey="passwords" title="密码管理">
                    <PasswordManagerTab />
                </Tab>
            </Tabs>
        </Container >
    )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Options />
    </React.StrictMode>,
);