import React, { useState, useEffect } from 'react';
import { Container, Form, Button, Col, Row, InputGroup, Modal, Alert } from 'react-bootstrap';
import { PasswordEntry } from '../../utils/models';
import { EncryptionUtil } from '../../utils/encryption';

interface PasswordManagerTabProps {
    // 简化版本：不再需要主密码相关属性
}

const PasswordManagerTab: React.FC<PasswordManagerTabProps> = () => {
    const [passwords, setPasswords] = useState<PasswordEntry[]>([]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [editingEntry, setEditingEntry] = useState<PasswordEntry | null>(null);
    const [deletingEntry, setDeletingEntry] = useState<PasswordEntry | null>(null);
    const [alert, setAlert] = useState<{ show: boolean; message: string; variant: string }>({ show: false, message: '', variant: 'success' });

    // 组件加载时直接加载密码列表
    useEffect(() => {
        loadPasswords();
    }, []);

    // 获取密码列表
    const loadPasswords = async () => {
        try {
            const data = await browser.storage.local.get(['passwords']);
            const storedPasswords: PasswordEntry[] = data.passwords || [];
            
            setPasswords(storedPasswords);
        } catch (error) {
            showAlert('加载密码列表失败', 'danger');
        }
    };

    // 显示提示信息
    const showAlert = (message: string, variant: string) => {
        setAlert({ show: true, message, variant });
        setTimeout(() => {
            setAlert({ show: false, message: '', variant: 'success' });
        }, 3000);
    };

    // 添加新密码
    const handleAddPassword = async (data: any) => {
        try {
            // 显示加载状态
            showAlert('正在添加密码...', 'info');
            
            // 验证输入数据
            const website = (data.website || '').toString().trim();
            const username = (data.username || '').toString().trim();
            const password = (data.password || '').toString().trim();
            const title = (data.title || '').toString().trim() || website;
            
            if (!website) {
                showAlert('请输入网站地址', 'danger');
                return;
            }
            
            if (!username) {
                showAlert('请输入用户名', 'danger');
                return;
            }
            
            if (!password) {
                showAlert('请输入密码', 'danger');
                return;
            }
            
            // 创建新的密码条目（使用简化加密）
            const newEntry = new PasswordEntry(
                website,
                username,
                EncryptionUtil.encryptPassword(password),
                title
            );
            
            // 添加到列表
            const updatedPasswords = [...passwords, newEntry];
            setPasswords(updatedPasswords);
            
            // 保存到存储
            await browser.storage.local.set({ passwords: updatedPasswords });
            
            // 关闭模态框并重置状态
            setShowAddModal(false);
            showAlert('密码添加成功！', 'success');
            
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : '未知错误';
            showAlert('添加密码失败: ' + errorMessage, 'danger');
        }
    };

    // 编辑密码
    const handleEditPassword = async (data: any) => {
        if (!editingEntry) return;
        
        try {
            showAlert('正在更新密码...', 'info');
            
            // 验证输入数据
            const website = (data.website || '').toString().trim();
            const username = (data.username || '').toString().trim();
            const password = (data.password || '').toString().trim();
            const title = (data.title || '').toString().trim() || website;
            
            if (!website) {
                showAlert('请输入网站地址', 'danger');
                return;
            }
            
            if (!username) {
                showAlert('请输入用户名', 'danger');
                return;
            }
            
            if (!password) {
                showAlert('请输入密码', 'danger');
                return;
            }
            
            // 更新密码条目（使用简化加密）
            const updatedEntry = new PasswordEntry(
                website,
                username,
                EncryptionUtil.encryptPassword(password),
                title
            );
            // 保持原来的 ID 和时间信息
            updatedEntry.id = editingEntry.id;
            updatedEntry.dateCreated = editingEntry.dateCreated;
            updatedEntry.dateModified = Date.now();
            
            // 更新列表中的条目
            const updatedPasswords = passwords.map(entry => 
                entry.id === editingEntry.id ? updatedEntry : entry
            );
            
            setPasswords(updatedPasswords);
            
            // 保存到存储
            await browser.storage.local.set({ passwords: updatedPasswords });
            
            // 关闭模态框并重置状态
            setShowEditModal(false);
            setEditingEntry(null);
            showAlert('密码更新成功！', 'success');
            
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : '未知错误';
            showAlert('更新密码失败: ' + errorMessage, 'danger');
        }
    };

    // 删除密码
    const handleDeletePassword = async () => {
        if (!deletingEntry) return;
        
        try {
            showAlert('正在删除密码...', 'info');
            
            // 从列表中移除条目
            const updatedPasswords = passwords.filter(entry => entry.id !== deletingEntry.id);
            
            setPasswords(updatedPasswords);
            
            // 保存到存储
            await browser.storage.local.set({ passwords: updatedPasswords });
            
            // 关闭模态框并重置状态
            setShowDeleteModal(false);
            setDeletingEntry(null);
            showAlert('密码删除成功！', 'success');
            
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : '未知错误';
            showAlert('删除密码失败: ' + errorMessage, 'danger');
        }
    };

    // 开始编辑密码
    const startEditPassword = async (entry: PasswordEntry) => {
        try {
            // 解密密码以便编辑（使用简化解密）
            const decryptedPassword = EncryptionUtil.decryptPassword(entry.password);
            // 创建一个新的 PasswordEntry 实例用于编辑
            const editEntry = new PasswordEntry(
                entry.website,
                entry.username,
                decryptedPassword, // 传入解密后的密码
                entry.title
            );
            // 保持原来的 ID 和时间信息
            editEntry.id = entry.id;
            editEntry.dateCreated = entry.dateCreated;
            editEntry.notes = entry.notes;
            
            setEditingEntry(editEntry);
            setShowEditModal(true);
        } catch (error) {
            showAlert('无法编辑密码，解密失败', 'danger');
        }
    };

    return (
        <Container fluid>
            {/* Alert显示 */}
            <Alert 
                show={alert.show} 
                variant={alert.variant} 
                onClose={() => setAlert({ show: false, message: '', variant: 'success' })} 
                dismissible
                style={{
                    position: 'fixed',
                    top: 20,
                    right: 20,
                    zIndex: 9999,
                    minWidth: '300px'
                }}
            >
                {alert.message}
            </Alert>

            <div style={{padding: '20px 0'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
                    <h4 style={{margin: 0, color: '#333', fontWeight: 'bold'}}>密码管理</h4>
                    <Button 
                        variant="primary" 
                        onClick={() => setShowAddModal(true)}
                        style={{padding: '8px 20px', fontSize: '14px', fontWeight: '500'}}
                    >
                        + 添加密码
                    </Button>
                </div>

                {passwords.length === 0 ? (
                    <div style={{textAlign: 'center', padding: '60px 20px', color: '#666'}}>
                        <div style={{fontSize: '48px', marginBottom: '16px'}}>🔐</div>
                        <h5 style={{marginBottom: '8px', color: '#999'}}>还没有保存的密码</h5>
                        <p style={{margin: 0, fontSize: '14px'}}>点击"添加密码"按钮开始添加您的第一个密码条目</p>
                    </div>
                ) : (
                    <div>
                        {passwords.map((entry, index) => (
                            <div key={entry.id} className="mb-3" style={{
                                background: 'white',
                                border: '1px solid #ddd',
                                borderRadius: '8px',
                                padding: '20px',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                            }}>
                                <div className="row align-items-center">
                                    {/* 网站信息 */}
                                    <div className="col-md-5 col-12 mb-2 mb-md-0">
                                        <div style={{fontSize: '14px', color: '#6c757d', marginBottom: '2px'}}>网站</div>
                                        <div style={{
                                            fontSize: '16px',
                                            fontWeight: '500',
                                            color: '#333',
                                            wordBreak: 'break-all'
                                        }}>
                                            {entry.website}
                                        </div>
                                    </div>
                                    
                                    {/* 用户名 */}
                                    <div className="col-md-4 col-12 mb-2 mb-md-0">
                                        <div style={{fontSize: '14px', color: '#6c757d', marginBottom: '2px'}}>用户名</div>
                                        <div style={{
                                            fontSize: '15px',
                                            color: '#333',
                                            wordBreak: 'break-word',
                                            fontFamily: 'monospace'
                                        }}>
                                            {entry.username}
                                        </div>
                                    </div>
                                    
                                    {/* 操作按钮 */}
                                    <div className="col-md-3 col-12">
                                        <div className="d-flex flex-wrap gap-2 justify-content-md-end justify-content-start">
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                onClick={() => startEditPassword(entry)}
                                                style={{fontSize: '12px', padding: '4px 12px'}}
                                            >
                                                编辑
                                            </Button>
                                            <Button
                                                variant="outline-danger"
                                                size="sm"
                                                onClick={() => {
                                                    setDeletingEntry(entry);
                                                    setShowDeleteModal(true);
                                                }}
                                                style={{fontSize: '12px', padding: '4px 12px'}}
                                            >
                                                删除
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                                
                                {/* 时间信息 */}
                                <div className="row mt-2">
                                    <div className="col-12">
                                        <small style={{color: '#999', fontSize: '12px'}}>
                                            创建于 {new Date(entry.dateCreated).toLocaleString()} 
                                            {entry.dateModified && entry.dateModified !== entry.dateCreated && 
                                                `, 修改于 ${new Date(entry.dateModified).toLocaleString()}`
                                            }
                                        </small>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* 添加密码模态框 */}
            <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                <Modal.Header closeButton style={{background: '#f8f9fa', borderBottom: '1px solid #ddd'}}>
                    <Modal.Title style={{fontSize: '18px', fontWeight: 'bold', color: '#333'}}>添加新密码</Modal.Title>
                </Modal.Header>
                <Modal.Body style={{padding: '30px'}}>
                    <Form onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.target as HTMLFormElement);
                        const data = {
                            website: formData.get('website') as string,
                            username: formData.get('username') as string,
                            password: formData.get('password') as string,
                            title: formData.get('title') as string
                        };
                        handleAddPassword(data);
                    }}>
                        <Form.Group className="mb-4">
                            <Form.Label style={{fontSize: '16px', fontWeight: '500', marginBottom: '8px'}}>网站地址 *</Form.Label>
                            <Form.Control
                                type="url"
                                name="website"
                                placeholder="https://example.com"
                                required
                                style={{fontSize: '16px', padding: '12px', height: '48px'}}
                            />
                        </Form.Group>
                        <Form.Group className="mb-4">
                            <Form.Label style={{fontSize: '16px', fontWeight: '500', marginBottom: '8px'}}>标题</Form.Label>
                            <Form.Control
                                type="text"
                                name="title"
                                placeholder="网站名称或备注（可选）"
                                style={{fontSize: '16px', padding: '12px', height: '48px'}}
                            />
                        </Form.Group>
                        <Form.Group className="mb-4">
                            <Form.Label style={{fontSize: '16px', fontWeight: '500', marginBottom: '8px'}}>用户名 *</Form.Label>
                            <Form.Control
                                type="text"
                                name="username"
                                placeholder="用户名或邮箱地址"
                                required
                                style={{fontSize: '16px', padding: '12px', height: '48px'}}
                            />
                        </Form.Group>
                        <Form.Group className="mb-4">
                            <Form.Label style={{fontSize: '16px', fontWeight: '500', marginBottom: '8px'}}>密码 *</Form.Label>
                            <Form.Control
                                type="password"
                                name="password"
                                placeholder="输入密码"
                                required
                                style={{fontSize: '16px', padding: '12px', height: '48px'}}
                            />
                        </Form.Group>
                        <div className="d-flex gap-3 justify-content-end">
                            <Button 
                                variant="secondary" 
                                type="button"
                                onClick={() => setShowAddModal(false)}
                                style={{padding: '10px 20px', fontSize: '16px'}}
                            >
                                取消
                            </Button>
                            <Button 
                                variant="primary" 
                                type="submit"
                                style={{padding: '10px 20px', fontSize: '16px'}}
                            >
                                添加密码
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* 编辑密码模态框 */}
            <Modal show={showEditModal} onHide={() => {
                setShowEditModal(false);
                setEditingEntry(null);
            }} size="lg" centered>
                <Modal.Header closeButton style={{background: '#f8f9fa', borderBottom: '1px solid #ddd'}}>
                    <Modal.Title style={{fontSize: '18px', fontWeight: 'bold', color: '#333'}}>编辑密码</Modal.Title>
                </Modal.Header>
                <Modal.Body style={{padding: '30px'}}>
                    <Form onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.target as HTMLFormElement);
                        const data = {
                            website: formData.get('website') as string,
                            username: formData.get('username') as string,
                            password: formData.get('password') as string,
                            title: formData.get('title') as string
                        };
                        handleEditPassword(data);
                    }}>
                        <Form.Group className="mb-4">
                            <Form.Label style={{fontSize: '16px', fontWeight: '500', marginBottom: '8px'}}>网站地址 *</Form.Label>
                            <Form.Control
                                type="url"
                                name="website"
                                placeholder="https://example.com"
                                required
                                defaultValue={editingEntry?.website || ''}
                                style={{fontSize: '16px', padding: '12px', height: '48px'}}
                            />
                        </Form.Group>
                        <Form.Group className="mb-4">
                            <Form.Label style={{fontSize: '16px', fontWeight: '500', marginBottom: '8px'}}>标题</Form.Label>
                            <Form.Control
                                type="text"
                                name="title"
                                placeholder="网站名称或备注（可选）"
                                defaultValue={editingEntry?.title || ''}
                                style={{fontSize: '16px', padding: '12px', height: '48px'}}
                            />
                        </Form.Group>
                        <Form.Group className="mb-4">
                            <Form.Label style={{fontSize: '16px', fontWeight: '500', marginBottom: '8px'}}>用户名 *</Form.Label>
                            <Form.Control
                                type="text"
                                name="username"
                                placeholder="用户名或邮箱地址"
                                required
                                defaultValue={editingEntry?.username || ''}
                                style={{fontSize: '16px', padding: '12px', height: '48px'}}
                            />
                        </Form.Group>
                        <Form.Group className="mb-4">
                            <Form.Label style={{fontSize: '16px', fontWeight: '500', marginBottom: '8px'}}>密码 *</Form.Label>
                            <Form.Control
                                type="password"
                                name="password"
                                placeholder="输入密码"
                                required
                                defaultValue={editingEntry?.password || ''}
                                style={{fontSize: '16px', padding: '12px', height: '48px'}}
                            />
                        </Form.Group>
                        <div className="d-flex gap-3 justify-content-end">
                            <Button 
                                variant="secondary" 
                                type="button"
                                onClick={() => {
                                    setShowEditModal(false);
                                    setEditingEntry(null);
                                }}
                                style={{padding: '10px 20px', fontSize: '16px'}}
                            >
                                取消
                            </Button>
                            <Button 
                                variant="primary" 
                                type="submit"
                                style={{padding: '10px 20px', fontSize: '16px'}}
                            >
                                更新密码
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* 删除确认模态框 */}
            <Modal show={showDeleteModal} onHide={() => {
                setShowDeleteModal(false);
                setDeletingEntry(null);
            }} centered>
                <Modal.Header closeButton style={{background: '#f8f9fa', borderBottom: '1px solid #ddd'}}>
                    <Modal.Title style={{fontSize: '18px', fontWeight: 'bold', color: '#333'}}>确认删除</Modal.Title>
                </Modal.Header>
                <Modal.Body style={{padding: '30px', textAlign: 'center'}}>
                    <div style={{fontSize: '48px', marginBottom: '16px'}}>⚠️</div>
                    <h5 style={{marginBottom: '16px', color: '#333'}}>确定要删除这个密码条目吗？</h5>
                    {deletingEntry && (
                        <div style={{background: '#f8f9fa', padding: '12px', borderRadius: '6px', marginBottom: '20px'}}>
                            <strong>{deletingEntry.website}</strong><br/>
                            <span style={{color: '#666'}}>{deletingEntry.username}</span>
                        </div>
                    )}
                    <p style={{margin: 0, color: '#666', fontSize: '14px'}}>
                        此操作无法撤销。删除后，您将无法恢复此密码条目。
                    </p>
                </Modal.Body>
                <Modal.Footer style={{justifyContent: 'center', gap: '12px'}}>
                    <Button 
                        variant="secondary" 
                        onClick={() => {
                            setShowDeleteModal(false);
                            setDeletingEntry(null);
                        }}
                        style={{padding: '10px 20px', fontSize: '16px'}}
                    >
                        取消
                    </Button>
                    <Button 
                        variant="danger" 
                        onClick={handleDeletePassword}
                        style={{padding: '10px 20px', fontSize: '16px'}}
                    >
                        确认删除
                    </Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default PasswordManagerTab;