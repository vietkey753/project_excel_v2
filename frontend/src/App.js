import React, { useState, useEffect } from 'react';
import {
    Card,
    Upload,
    Button,
    Select,
    message,
    Typography,
    Row,
    Col,
    Divider,
    List,
    Spin,
    Alert,
    InputNumber,
    Space,
    Table,
    Modal,
    Tabs
} from 'antd';
import {
    InboxOutlined,
    DeleteOutlined,
    PlayCircleOutlined,
    FileExcelOutlined,
    DownloadOutlined,
    EyeOutlined,
    SwapOutlined
} from '@ant-design/icons';
import axios from 'axios';

const { Title, Text } = Typography;
const { Option } = Select;
const { Dragger } = Upload;
const { TabPane } = Tabs;

function App() {
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [processing, setProcessing] = useState(false);

    // Source file data
    const [sourceFile, setSourceFile] = useState('');
    const [sourceSheets, setSourceSheets] = useState([]);
    const [sourceSheet, setSourceSheet] = useState('');
    const [sourceColumns, setSourceColumns] = useState([]);
    const [sourceCompareColumn, setSourceCompareColumn] = useState(''); // Cột để so sánh (mã nhân viên)
    const [sourceDataColumn, setSourceDataColumn] = useState('');       // Cột dữ liệu cần lấy
    const [sourceStartRow, setSourceStartRow] = useState(2);

    // Optional secondary comparison columns
    const [sourceCompareColumn2, setSourceCompareColumn2] = useState(''); // Cột so sánh thứ 2 (họ tên)

    // Target file data
    const [targetFile, setTargetFile] = useState('');
    const [targetSheets, setTargetSheets] = useState([]);
    const [targetSheet, setTargetSheet] = useState('');
    const [targetColumns, setTargetColumns] = useState([]);
    const [targetCompareColumn, setTargetCompareColumn] = useState(''); // Cột để so sánh (mã nhân viên)
    const [targetDataColumn, setTargetDataColumn] = useState('');       // Cột đích để insert
    const [targetStartRow, setTargetStartRow] = useState(2);

    // Optional secondary comparison columns
    const [targetCompareColumn2, setTargetCompareColumn2] = useState(''); // Cột so sánh thứ 2 (họ tên)

    // Comparison data
    const [comparisonResult, setComparisonResult] = useState(null);
    const [showComparison, setShowComparison] = useState(false);

    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [newFileName, setNewFileName] = useState('');

    useEffect(() => {
        loadFiles();
    }, []);

    const loadFiles = async () => {
        try {
            setLoading(true);
            const response = await axios.get('http://localhost:8080/files');
            if (response.data.success) {
                setFiles(response.data.data || []);
            }
        } catch (error) {
            console.error('Load files error:', error);
            message.error('Failed to load files');
        } finally {
            setLoading(false);
        }
    };

    const handleUpload = async (file) => {
        console.log('Uploading file:', file.name, 'Size:', file.size, 'bytes');

        // Check file extension before upload
        const fileName = file.name.toLowerCase();
        if (!fileName.endsWith('.xlsx')) {
            message.error('Only Excel files (.xlsx) are supported');
            return false;
        }

        const formData = new FormData();
        formData.append('file', file);

        try {
            setLoading(true);
            console.log('Sending upload request...');

            const response = await axios.post('http://localhost:8080/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                timeout: 60000,
            });

            console.log('Upload response:', response.data);

            if (response.data.success) {
                message.success('File uploaded successfully');
                loadFiles();
            } else {
                message.error(response.data.message);
            }
        } catch (error) {
            console.error('Upload error:', error);
            if (error.response) {
                console.error('Error response:', error.response.data);
                message.error(error.response.data?.message || `Upload failed: ${error.response.status}`);
            } else if (error.request) {
                message.error('Network error - cannot connect to server');
            } else {
                message.error('Upload failed: ' + error.message);
            }
        } finally {
            setLoading(false);
        }

        return false;
    };

    const handleDeleteFile = async (filename) => {
        try {
            const encodedFilename = encodeURIComponent(filename);
            console.log('Deleting file:', filename, 'Encoded:', encodedFilename);

            const response = await axios.delete(`http://localhost:8080/file/${encodedFilename}`);
            if (response.data.success) {
                message.success('File deleted successfully');
                loadFiles();
                // Reset selections if deleted file was selected
                if (sourceFile === filename) {
                    setSourceFile('');
                    setSourceSheets([]);
                    setSourceSheet('');
                    setSourceColumns([]);
                    setSourceCompareColumn('');
                    setSourceCompareColumn2('');
                    setSourceDataColumn('');
                }
                if (targetFile === filename) {
                    setTargetFile('');
                    setTargetSheets([]);
                    setTargetSheet('');
                    setTargetColumns([]);
                    setTargetCompareColumn('');
                    setTargetCompareColumn2('');
                    setTargetDataColumn('');
                }
            } else {
                message.error(response.data.message);
            }
        } catch (error) {
            console.error('Delete error:', error);
            if (error.response) {
                message.error(error.response.data?.message || `Delete failed: ${error.response.status}`);
            } else {
                message.error('Delete failed: ' + error.message);
            }
        }
    };

    const loadExcelInfo = async (filename, type) => {
        try {
            const encodedFilename = encodeURIComponent(filename);
            console.log('Loading excel info for:', filename, 'Encoded:', encodedFilename);

            const response = await axios.get(`http://localhost:8080/excel-info/${encodedFilename}`);
            if (response.data.success) {
                if (type === 'source') {
                    setSourceSheets(response.data.data.sheets);
                } else {
                    setTargetSheets(response.data.data.sheets);
                }
            } else {
                message.error(response.data.message);
            }
        } catch (error) {
            console.error('Error loading excel info:', error);
            message.error(`Failed to load ${type} file info: ${error.response?.data?.message || error.message}`);
        }
    };

    const loadSheetColumns = async (filename, sheetname, type) => {
        try {
            const encodedFilename = encodeURIComponent(filename);
            const encodedSheetname = encodeURIComponent(sheetname);
            console.log('Loading sheet columns for:', filename, sheetname, 'Encoded:', encodedFilename, encodedSheetname);

            const response = await axios.get(`http://localhost:8080/sheet-columns/${encodedFilename}/${encodedSheetname}`);
            if (response.data.success) {
                if (type === 'source') {
                    setSourceColumns(response.data.data.columns);
                } else {
                    setTargetColumns(response.data.data.columns);
                }
            } else {
                message.error(response.data.message);
            }
        } catch (error) {
            console.error('Error loading sheet columns:', error);
            message.error(`Failed to load ${type} sheet columns: ${error.response?.data?.message || error.message}`);
        }
    };

    const handleSourceFileChange = (value) => {
        setSourceFile(value);
        setSourceSheet('');
        setSourceCompareColumn('');
        setSourceCompareColumn2('');
        setSourceDataColumn('');
        setSourceColumns([]);
        if (value) {
            loadExcelInfo(value, 'source');
        }
    };

    const handleSourceSheetChange = (value) => {
        setSourceSheet(value);
        setSourceCompareColumn('');
        setSourceCompareColumn2('');
        setSourceDataColumn('');
        if (value) {
            loadSheetColumns(sourceFile, value, 'source');
        }
    };

    const handleTargetFileChange = (value) => {
        setTargetFile(value);
        setTargetSheet('');
        setTargetCompareColumn('');
        setTargetCompareColumn2('');
        setTargetDataColumn('');
        setTargetColumns([]);
        if (value) {
            loadExcelInfo(value, 'target');
        }
    };

    const handleTargetSheetChange = (value) => {
        setTargetSheet(value);
        setTargetCompareColumn('');
        setTargetCompareColumn2('');
        setTargetDataColumn('');
        if (value) {
            loadSheetColumns(targetFile, value, 'target');
        }
    };

    const handleCompareData = async () => {
        if (!sourceFile || !sourceSheet || !targetFile || !targetSheet || !sourceCompareColumn || !targetCompareColumn) {
            message.error('Please select files, sheets, and compare columns for both source and target');
            return;
        }

        try {
            setProcessing(true);
            setError(null);

            const requestData = {
                sourceFile,
                sourceSheet,
                sourceCompareColumn,
                sourceDataColumn,
                sourceStartRow: sourceStartRow || 2,
                targetFile,
                targetSheet,
                targetCompareColumn,
                targetStartRow: targetStartRow || 2,
                // Add optional secondary comparison columns
                ...(sourceCompareColumn2 && { sourceCompareColumn2 }),
                ...(targetCompareColumn2 && { targetCompareColumn2 }),
            };

            console.log('Compare request:', requestData);

            const response = await axios.post('http://localhost:8080/compare-data', requestData);

            if (response.data.success) {
                setComparisonResult(response.data.data);
                setShowComparison(true);
                message.success(response.data.message);
            } else {
                setError(response.data.message);
                message.error(response.data.message);
            }
        } catch (error) {
            console.error('Compare error:', error);
            const errorMsg = error.response?.data?.message || 'Failed to compare data';
            setError(errorMsg);
            message.error(errorMsg);
        } finally {
            setProcessing(false);
        }
    };

    const handleDownload = (filename) => {
        const downloadUrl = `http://localhost:8080/download/${encodeURIComponent(filename)}`;
        window.open(downloadUrl, '_blank');
    };

    const handleProcessData = async () => {
        if (!sourceFile || !sourceSheet || !sourceCompareColumn || !sourceDataColumn ||
            !targetFile || !targetSheet || !targetCompareColumn || !targetDataColumn) {
            message.error('Please fill all required fields for data transfer');
            return;
        }

        // Show progress message with estimated time
        const hideProgressMessage = message.loading({
            content: 'Processing Excel data... This may take 1-2 minutes for large files. Please wait...',
            duration: 0 // Don't auto hide
        });

        try {
            setProcessing(true);
            setError(null);
            setResult(null);

            const requestData = {
                sourceFile,
                sourceSheet,
                sourceCompareColumn,
                sourceDataColumn,
                sourceStartRow: sourceStartRow || 2,
                targetFile,
                targetSheet,
                targetCompareColumn,
                targetDataColumn,
                targetStartRow: targetStartRow || 2,
                // Add optional secondary comparison columns
                ...(sourceCompareColumn2 && { sourceCompareColumn2 }),
                ...(targetCompareColumn2 && { targetCompareColumn2 }),
            };

            console.log('Insert request:', requestData);

            const response = await axios.post('http://localhost:8080/insert-data', requestData);

            hideProgressMessage(); // Hide the progress message

            if (response.data.success) {
                setResult(response.data.data);
                setNewFileName(response.data.data.updated_filename || '');
                message.success(response.data.message);
                // Reload files to refresh the list
                loadFiles();
            } else {
                setError(response.data.message);
                message.error(response.data.message);
            }
        } catch (error) {
            hideProgressMessage(); // Hide the progress message on error
            console.error('Process error:', error);
            const errorMsg = error.response?.data?.message || 'Failed to process data';
            setError(errorMsg);
            message.error(errorMsg);
        } finally {
            setProcessing(false);
        }
    };

    const uploadProps = {
        name: 'file',
        multiple: false,
        accept: '.xlsx',
        beforeUpload: handleUpload,
        showUploadList: false,
    };

    return (
        <div className="app-container">
            <Card className="main-card">
                <Title level={2} style={{ textAlign: 'center', marginBottom: 32 }}>
                    <FileExcelOutlined /> Excel Data Processor
                </Title>

                {/* Upload Section */}
                <Card title="1. Upload Excel Files" className="upload-section">
                    <Dragger {...uploadProps} className="dropzone">
                        <div className="upload-icon">
                            <InboxOutlined />
                        </div>
                        <div className="upload-text">
                            Click or drag Excel files to upload
                        </div>
                        <div className="upload-hint">
                            Support .xlsx files only
                        </div>
                    </Dragger>

                    {loading && <Spin style={{ marginTop: 16 }} />}

                    {files.length > 0 && (
                        <div style={{ marginTop: 24 }}>
                            <Title level={4}>Uploaded Files</Title>
                            <List
                                dataSource={files}
                                renderItem={(file) => (
                                    <List.Item
                                        actions={[
                                            <Button
                                                type="text"
                                                danger
                                                icon={<DeleteOutlined />}
                                                onClick={() => handleDeleteFile(file)}
                                            >
                                                Delete
                                            </Button>
                                        ]}
                                    >
                                        <List.Item.Meta
                                            avatar={<FileExcelOutlined style={{ fontSize: 24, color: '#52c41a' }} />}
                                            title={file}
                                        />
                                    </List.Item>
                                )}
                            />
                        </div>
                    )}
                </Card>

                <Divider />

                {/* Data Processing Section */}
                <Card title="2. Configure Employee Code Matching & Data Transfer">
                    <Tabs defaultActiveKey="1">
                        <TabPane tab="📊 Data Analysis" key="1">
                            <Card type="inner" title="Setup Comparison Parameters">
                                <Row gutter={[16, 16]}>
                                    <Col xs={24} md={12}>
                                        <Title level={5}>📤 Source File Configuration</Title>
                                        <Space direction="vertical" style={{ width: '100%' }}>
                                            <div>
                                                <Text strong>Source File:</Text>
                                                <Select
                                                    style={{ width: '100%', marginTop: 8 }}
                                                    placeholder="Select source file"
                                                    value={sourceFile}
                                                    onChange={handleSourceFileChange}
                                                >
                                                    {files.map(file => (
                                                        <Option key={file} value={file}>{file}</Option>
                                                    ))}
                                                </Select>
                                            </div>
                                            <div>
                                                <Text strong>Source Sheet:</Text>
                                                <Select
                                                    style={{ width: '100%', marginTop: 8 }}
                                                    placeholder="Select source sheet"
                                                    value={sourceSheet}
                                                    onChange={handleSourceSheetChange}
                                                    disabled={!sourceFile}
                                                >
                                                    {sourceSheets.map(sheet => (
                                                        <Option key={sheet} value={sheet}>{sheet}</Option>
                                                    ))}
                                                </Select>
                                            </div>
                                            <div>
                                                <Text strong>Employee Code Column (Source):</Text>
                                                <Select
                                                    style={{ width: '100%', marginTop: 8 }}
                                                    placeholder="Column containing employee codes"
                                                    value={sourceCompareColumn}
                                                    onChange={setSourceCompareColumn}
                                                    disabled={!sourceSheet}
                                                >
                                                    {sourceColumns.map(column => (
                                                        <Option key={column} value={column}>{column}</Option>
                                                    ))}
                                                </Select>
                                            </div>
                                            <div>
                                                <Text strong>Alternative Comparison Column (Optional):</Text>
                                                <Select
                                                    style={{ width: '100%', marginTop: 8 }}
                                                    placeholder="Alternative column (e.g., Full Name)"
                                                    value={sourceCompareColumn2}
                                                    onChange={setSourceCompareColumn2}
                                                    disabled={!sourceSheet}
                                                    allowClear
                                                >
                                                    {sourceColumns.map(column => (
                                                        <Option key={column} value={column}>{column}</Option>
                                                    ))}
                                                </Select>
                                            </div>
                                            <div>
                                                <Text strong>Start Row (Source):</Text>
                                                <InputNumber
                                                    style={{ width: '100%', marginTop: 8 }}
                                                    min={1}
                                                    value={sourceStartRow}
                                                    onChange={setSourceStartRow}
                                                    placeholder="Row 2 (default)"
                                                />
                                            </div>
                                        </Space>
                                    </Col>
                                    <Col xs={24} md={12}>
                                        <Title level={5}>📥 Target File Configuration</Title>
                                        <Space direction="vertical" style={{ width: '100%' }}>
                                            <div>
                                                <Text strong>Target File:</Text>
                                                <Select
                                                    style={{ width: '100%', marginTop: 8 }}
                                                    placeholder="Select target file"
                                                    value={targetFile}
                                                    onChange={handleTargetFileChange}
                                                >
                                                    {files.map(file => (
                                                        <Option key={file} value={file}>{file}</Option>
                                                    ))}
                                                </Select>
                                            </div>
                                            <div>
                                                <Text strong>Target Sheet:</Text>
                                                <Select
                                                    style={{ width: '100%', marginTop: 8 }}
                                                    placeholder="Select target sheet"
                                                    value={targetSheet}
                                                    onChange={handleTargetSheetChange}
                                                    disabled={!targetFile}
                                                >
                                                    {targetSheets.map(sheet => (
                                                        <Option key={sheet} value={sheet}>{sheet}</Option>
                                                    ))}
                                                </Select>
                                            </div>
                                            <div>
                                                <Text strong>Employee Code Column (Target):</Text>
                                                <Select
                                                    style={{ width: '100%', marginTop: 8 }}
                                                    placeholder="Column containing employee codes"
                                                    value={targetCompareColumn}
                                                    onChange={setTargetCompareColumn}
                                                    disabled={!targetSheet}
                                                >
                                                    {targetColumns.map(column => (
                                                        <Option key={column} value={column}>{column}</Option>
                                                    ))}
                                                </Select>
                                            </div>
                                            <div>
                                                <Text strong>Alternative Comparison Column (Optional):</Text>
                                                <Select
                                                    style={{ width: '100%', marginTop: 8 }}
                                                    placeholder="Alternative column (e.g., Full Name)"
                                                    value={targetCompareColumn2}
                                                    onChange={setTargetCompareColumn2}
                                                    disabled={!targetSheet}
                                                    allowClear
                                                >
                                                    {targetColumns.map(column => (
                                                        <Option key={column} value={column}>{column}</Option>
                                                    ))}
                                                </Select>
                                            </div>
                                            <div>
                                                <Text strong>Start Row (Target):</Text>
                                                <InputNumber
                                                    style={{ width: '100%', marginTop: 8 }}
                                                    min={1}
                                                    value={targetStartRow}
                                                    onChange={setTargetStartRow}
                                                    placeholder="Row 2 (default)"
                                                />
                                            </div>
                                        </Space>
                                    </Col>
                                </Row>

                                <div style={{ textAlign: 'center', marginTop: 24 }}>
                                    <Button
                                        type="primary"
                                        icon={<EyeOutlined />}
                                        onClick={handleCompareData}
                                        loading={processing}
                                        disabled={!sourceFile || !sourceSheet || !targetFile || !targetSheet || !sourceCompareColumn || !targetCompareColumn}
                                    >
                                        Analyze & Compare Employee Codes
                                    </Button>
                                </div>
                            </Card>
                        </TabPane>

                        <TabPane tab="🔄 Data Transfer" key="2">
                            <Alert
                                message="💡 Multiple Column Comparison"
                                description="You can now use a secondary comparison column as a fallback. If the primary column (Employee Code) doesn't match, the system will try the alternative column (e.g., Full Name). This uses OR logic: Primary column OR Alternative column."
                                type="info"
                                style={{ marginBottom: 16 }}
                                showIcon
                            />
                            <Row gutter={[24, 16]}>
                                {/* Source Configuration */}
                                <Col xs={24} lg={12}>
                                    <Card type="inner" title="📤 Source (From)" className="step-card">
                                        <div className="form-item">
                                            <Text strong>Source File:</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Choose source file"
                                                value={sourceFile}
                                                onChange={handleSourceFileChange}
                                            >
                                                {files.map(file => (
                                                    <Option key={file} value={file}>{file}</Option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div className="form-item" style={{ marginTop: 16 }}>
                                            <Text strong>Source Sheet:</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Choose source sheet"
                                                value={sourceSheet}
                                                onChange={handleSourceSheetChange}
                                                disabled={!sourceFile}
                                            >
                                                {sourceSheets.map(sheet => (
                                                    <Option key={sheet} value={sheet}>{sheet}</Option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div className="form-item" style={{ marginTop: 16 }}>
                                            <Text strong>Employee Code Column:</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Column to match employees"
                                                value={sourceCompareColumn}
                                                onChange={setSourceCompareColumn}
                                                disabled={!sourceSheet}
                                            >
                                                {sourceColumns.map(column => (
                                                    <Option key={column} value={column}>{column}</Option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div className="form-item" style={{ marginTop: 16 }}>
                                            <Text strong>Alternative Comparison Column (Optional):</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Alternative column (e.g., Full Name)"
                                                value={sourceCompareColumn2}
                                                onChange={setSourceCompareColumn2}
                                                disabled={!sourceSheet}
                                                allowClear
                                            >
                                                {sourceColumns.map(column => (
                                                    <Option key={column} value={column}>{column}</Option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div className="form-item" style={{ marginTop: 16 }}>
                                            <Text strong>Data Column (to copy):</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Data column to copy"
                                                value={sourceDataColumn}
                                                onChange={setSourceDataColumn}
                                                disabled={!sourceSheet}
                                            >
                                                {sourceColumns.map(column => (
                                                    <Option key={column} value={column}>{column}</Option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div className="form-item" style={{ marginTop: 16 }}>
                                            <Text strong>Start Row:</Text>
                                            <InputNumber
                                                style={{ width: '100%', marginTop: 8 }}
                                                min={1}
                                                value={sourceStartRow}
                                                onChange={setSourceStartRow}
                                            />
                                        </div>
                                    </Card>
                                </Col>

                                {/* Target Configuration */}
                                <Col xs={24} lg={12}>
                                    <Card type="inner" title="📥 Target (To)" className="step-card">
                                        <div className="form-item">
                                            <Text strong>Target File:</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Choose target file"
                                                value={targetFile}
                                                onChange={handleTargetFileChange}
                                            >
                                                {files.map(file => (
                                                    <Option key={file} value={file}>{file}</Option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div className="form-item" style={{ marginTop: 16 }}>
                                            <Text strong>Target Sheet:</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Choose target sheet"
                                                value={targetSheet}
                                                onChange={handleTargetSheetChange}
                                                disabled={!targetFile}
                                            >
                                                {targetSheets.map(sheet => (
                                                    <Option key={sheet} value={sheet}>{sheet}</Option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div className="form-item" style={{ marginTop: 16 }}>
                                            <Text strong>Employee Code Column:</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Column to match employees"
                                                value={targetCompareColumn}
                                                onChange={setTargetCompareColumn}
                                                disabled={!targetSheet}
                                            >
                                                {targetColumns.map(column => (
                                                    <Option key={column} value={column}>{column}</Option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div className="form-item" style={{ marginTop: 16 }}>
                                            <Text strong>Alternative Comparison Column (Optional):</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Alternative column (e.g., Full Name)"
                                                value={targetCompareColumn2}
                                                onChange={setTargetCompareColumn2}
                                                disabled={!targetSheet}
                                                allowClear
                                            >
                                                {targetColumns.map(column => (
                                                    <Option key={column} value={column}>{column}</Option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div className="form-item" style={{ marginTop: 16 }}>
                                            <Text strong>Target Column (destination):</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Column to insert data"
                                                value={targetDataColumn}
                                                onChange={setTargetDataColumn}
                                                disabled={!targetSheet}
                                            >
                                                {targetColumns.map(column => (
                                                    <Option key={column} value={column}>{column}</Option>
                                                ))}
                                            </Select>
                                        </div>

                                        <div className="form-item" style={{ marginTop: 16 }}>
                                            <Text strong>Start Row:</Text>
                                            <InputNumber
                                                style={{ width: '100%', marginTop: 8 }}
                                                min={1}
                                                value={targetStartRow}
                                                onChange={setTargetStartRow}
                                            />
                                        </div>
                                    </Card>
                                </Col>
                            </Row>

                            <div style={{ textAlign: 'center', marginTop: 32 }}>
                                <Button
                                    type="primary"
                                    size="large"
                                    icon={<SwapOutlined />}
                                    onClick={handleProcessData}
                                    loading={processing}
                                    disabled={!sourceFile || !sourceSheet || !sourceCompareColumn || !sourceDataColumn ||
                                        !targetFile || !targetSheet || !targetCompareColumn || !targetDataColumn}
                                    className="process-button"
                                >
                                    {processing ? 'Processing Data...' : 'Start Employee Data Transfer'}
                                </Button>
                            </div>
                        </TabPane>
                    </Tabs>
                </Card>

                {/* Comparison Results */}
                {comparisonResult && (
                    <Card title="📋 Employee Code Comparison Results" style={{ marginTop: 24 }}>
                        <Row gutter={[16, 16]}>
                            <Col xs={24} md={8}>
                                <Card type="inner" title="✅ Matched Employees" size="small" style={{ backgroundColor: '#f6ffed' }}>
                                    <Text strong style={{ color: '#52c41a' }}>{comparisonResult.matchedData?.length || 0} matches found</Text>
                                    {comparisonResult.matchedData?.length > 0 && (
                                        <Table
                                            size="small"
                                            dataSource={comparisonResult.matchedData.slice(0, 5)}
                                            columns={[
                                                { title: 'Employee Code', dataIndex: 'compareValue', key: 'compareValue' },
                                                { title: 'Source Row', dataIndex: 'sourceRow', key: 'sourceRow' },
                                                { title: 'Target Row', dataIndex: 'targetRow', key: 'targetRow' },
                                                { title: 'Data', dataIndex: 'dataValue', key: 'dataValue' },
                                            ]}
                                            pagination={false}
                                            style={{ marginTop: 8 }}
                                        />
                                    )}
                                    {comparisonResult.matchedData?.length > 5 && (
                                        <Text type="secondary">...and {comparisonResult.matchedData.length - 5} more</Text>
                                    )}
                                </Card>
                            </Col>
                            <Col xs={24} md={8}>
                                <Card type="inner" title="❌ Source Only" size="small" style={{ backgroundColor: '#fff7e6' }}>
                                    <Text strong style={{ color: '#fa8c16' }}>{comparisonResult.unmatchedSource?.length || 0} employees only in source</Text>
                                    {comparisonResult.unmatchedSource?.length > 0 && (
                                        <Table
                                            size="small"
                                            dataSource={comparisonResult.unmatchedSource.slice(0, 5)}
                                            columns={[
                                                { title: 'Employee Code', dataIndex: 'value', key: 'value' },
                                                { title: 'Row', dataIndex: 'row', key: 'row' },
                                            ]}
                                            pagination={false}
                                            style={{ marginTop: 8 }}
                                        />
                                    )}
                                    {comparisonResult.unmatchedSource?.length > 5 && (
                                        <Text type="secondary">...and {comparisonResult.unmatchedSource.length - 5} more</Text>
                                    )}
                                </Card>
                            </Col>
                            <Col xs={24} md={8}>
                                <Card type="inner" title="❓ Target Only" size="small" style={{ backgroundColor: '#fff2f0' }}>
                                    <Text strong style={{ color: '#ff4d4f' }}>{comparisonResult.unmatchedTarget?.length || 0} employees only in target</Text>
                                    {comparisonResult.unmatchedTarget?.length > 0 && (
                                        <Table
                                            size="small"
                                            dataSource={comparisonResult.unmatchedTarget.slice(0, 5)}
                                            columns={[
                                                { title: 'Employee Code', dataIndex: 'value', key: 'value' },
                                                { title: 'Row', dataIndex: 'row', key: 'row' },
                                            ]}
                                            pagination={false}
                                            style={{ marginTop: 8 }}
                                        />
                                    )}
                                    {comparisonResult.unmatchedTarget?.length > 5 && (
                                        <Text type="secondary">...and {comparisonResult.unmatchedTarget.length - 5} more</Text>
                                    )}
                                </Card>
                            </Col>
                        </Row>
                    </Card>
                )}

                {/* Result Section */}
                {result && (
                    <Card title="✅ Transfer Results" style={{ marginTop: 24 }}>
                        <Alert
                            message="Data Transfer Completed Successfully!"
                            description={
                                <div>
                                    <div>Successfully matched <strong>{result.matched_count}</strong> employee codes and updated <strong>{result.updated_count}</strong> data entries</div>
                                    {result.secondary_mappings > 0 && (
                                        <div style={{ marginTop: 8 }}>
                                            📊 <strong>Source mappings:</strong> {result.source_mappings} primary + {result.secondary_mappings} secondary
                                        </div>
                                    )}
                                    {result.target_only_count > 0 && (
                                        <div style={{ marginTop: 8 }}>
                                            🔴 <strong>{result.target_only_count}</strong> target-only rows marked in red
                                        </div>
                                    )}
                                </div>
                            }
                            type="success"
                            showIcon
                            style={{ marginBottom: 16 }}
                        />

                        {result.updated_filename && (
                            <div>
                                <Alert
                                    message="📁 File Ready for Download"
                                    description={`Your updated Excel file "${result.updated_filename}" is ready to download with all data changes applied.`}
                                    type="info"
                                    showIcon
                                    style={{ marginBottom: 16 }}
                                />
                                <Space direction="vertical" style={{ width: '100%' }}>
                                    <Text strong>Updated file: {result.updated_filename}</Text>
                                    <Button
                                        type="primary"
                                        icon={<DownloadOutlined />}
                                        onClick={() => handleDownload(result.updated_filename)}
                                        size="large"
                                    >
                                        Download Updated File
                                    </Button>
                                </Space>
                            </div>
                        )}
                    </Card>
                )}

                {/* Error Section */}
                {error && (
                    <Alert
                        message="Operation Failed"
                        description={error}
                        type="error"
                        showIcon
                        style={{ marginTop: 24 }}
                    />
                )}
            </Card>
        </div>
    );
}

export default App;
