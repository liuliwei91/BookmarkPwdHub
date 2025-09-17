import React, { useState, useEffect } from 'react'
import ReactDOM from 'react-dom/client';
import { Dropdown, Badge, Modal, Button, Container, Row, Col } from 'react-bootstrap';
import { IconContext } from 'react-icons'
import {
    AiOutlineCloudUpload, AiOutlineCloudDownload,
    AiOutlineCloudSync, AiOutlineSetting, AiOutlineClear,
    AiOutlineInfoCircle, AiOutlineGithub
} from 'react-icons/ai'
import 'bootstrap/dist/css/bootstrap.min.css';
import './popup.css'

const Popup: React.FC = () => {
    const [count, setCount] = useState({ local: "0", remote: "0" })
    const [showConfirm, setShowConfirm] = useState(false);
    const [actionName, setActionName] = useState('');

    useEffect(() => {
        document.addEventListener('click', (e: MouseEvent) => {
            let elem = e.target as HTMLInputElement;
            if (elem != null && elem.className === 'dropdown-item') {
                const action = elem.name;
                
                // 为下载操作添加确认弹框
                if (action === 'download') {
                    setActionName(action);
                    setShowConfirm(true);
                    return;
                }
                
                elem.setAttribute('disabled', 'disabled');
                browser.runtime.sendMessage({ name: action })
                    .then((res) => {
                        elem.removeAttribute('disabled');
                    })
                    .catch(c => {
                        // Handle error silently
                    });
            }
        });
    }, [])

    useEffect(() => {
        let getSetting = async () => {
            let data = await browser.storage.local.get(["localCount", "remoteCount"]);
            setCount({ local: data["localCount"], remote: data["remoteCount"] });
        }
        getSetting();
    }, [])

    const handleConfirm = () => {
        setShowConfirm(false);
        // 执行下载操作
        browser.runtime.sendMessage({ name: actionName })
            .then((res) => {
                // Download completed
            })
            .catch(c => {
                // Handle error silently
            });
    }

    const handleCancel = () => {
        setShowConfirm(false);
    }

    // 打开设置页面
    const openSettings = () => {
        browser.runtime.openOptionsPage();
    }

    return (
        <IconContext.Provider value={{ className: 'dropdown-item-icon' }}>
            <>
                <Container className="popup-container">
                    <Row>
                        <Col>
                            <h5>BookmarkPwdHub</h5>
                        </Col>
                    </Row>
                    <Row>
                        <Col>
                            <Dropdown.Menu show className="main-menu">
                                <Dropdown.Item name='upload' as="button" title={browser.i18n.getMessage('uploadBookmarksDesc')}>
                                    <AiOutlineCloudUpload />{browser.i18n.getMessage('uploadBookmarks')}
                                </Dropdown.Item>
                                <Dropdown.Item name='download' as="button" title={browser.i18n.getMessage('downloadBookmarksDesc')}>
                                    <AiOutlineCloudDownload />{browser.i18n.getMessage('downloadBookmarks')}
                                </Dropdown.Item>
                                <Dropdown.Item name='removeAll' as="button" title={browser.i18n.getMessage('removeAllBookmarksDesc')}>
                                    <AiOutlineClear />{browser.i18n.getMessage('removeAllBookmarks')}
                                </Dropdown.Item>
                                <Dropdown.Divider />
                                <Dropdown.Item onClick={openSettings}>
                                    <AiOutlineSetting />{browser.i18n.getMessage('settings')}
                                </Dropdown.Item>
                                <Dropdown.ItemText>
                                    <AiOutlineInfoCircle />
                                    <a href="https://github.com/liuliwei91/BookmarkPwdHub" target="_blank">{browser.i18n.getMessage('help')}</a>|
                                    <Badge id="localCount" variant="light" title={browser.i18n.getMessage('localCount')}>{count["local"]}</Badge>/
                                    <Badge id="remoteCount" variant="light" title={browser.i18n.getMessage('remoteCount')}>{count["remote"]}</Badge>|
                                    <a href="https://github.com/liuliwei91" target="_blank" title={browser.i18n.getMessage('author')}>
                                        <AiOutlineGithub />
                                    </a>
                                </Dropdown.ItemText>
                            </Dropdown.Menu>
                        </Col>
                    </Row>
                </Container>
                
                <Modal show={showConfirm} onHide={handleCancel}>
                    <Modal.Header closeButton>
                        <Modal.Title>{browser.i18n.getMessage('confirmAction' as any)}</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>{browser.i18n.getMessage('downloadConfirmMessage' as any)}</Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCancel}>
                            {browser.i18n.getMessage('cancel' as any)}
                        </Button>
                        <Button variant="primary" onClick={handleConfirm}>
                            {browser.i18n.getMessage('confirm' as any)}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </IconContext.Provider>
    )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <Popup />
    </React.StrictMode>,
);


