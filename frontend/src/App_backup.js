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
    const [sourceColumn, setSourceColumn] = useState('');
    const [sourceStartRow, setSourceStartRow] = useState(11);

    // Target file data
    const [targetFile, setTargetFile] = useState('');
    const [targetSheets, setTargetSheets] = useState([]);
    const [targetSheet, setTargetSheet] = useState('');
    const [targetColumns, setTargetColumns] = useState([]);
    const [targetColumn, setTargetColumn] = useState('');
    const [targetStartRow, setTargetStartRow] = useState(14);

    // Comparison data
    const [compareColumn, setCompareColumn] = useState('');
    const [dataColumn, setDataColumn] = useState('');
    const [comparisonResult, setComparisonResult] = useState(null);
    const [showComparison, setShowComparison] = useState(false); const [result, setResult] = useState(null);
    const [error, setError] = useState(null);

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
    }; const handleUpload = async (file) => {
        console.log('Uploading file:', file.name, 'Size:', file.size, 'bytes');

        const formData = new FormData();
        formData.append('file', file);

        try {
            setLoading(true);
            console.log('Sending upload request...');

            const response = await axios.post('http://localhost:8080/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                timeout: 60000, // 60 seconds timeout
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

        return false; // Prevent default upload behavior
    }; const handleDeleteFile = async (filename) => {
        try {
            // Encode filename to handle special characters
            const encodedFilename = encodeURIComponent(filename);
            console.log('Deleting file:', filename, 'Encoded:', encodedFilename);

            const response = await axios.delete(`http://localhost:8080/file/${encodedFilename}`);

            console.log('Delete response:', response.data);
            if (response.data.success) {
                message.success('File deleted successfully');
                loadFiles();
                // Reset selections if deleted file was selected
                if (sourceFile === filename) {
                    setSourceFile('');
                    setSourceSheets([]);
                    setSourceSheet('');
                    setSourceColumns([]);
                    setSourceColumn('');
                }
                if (targetFile === filename) {
                    setTargetFile('');
                    setTargetSheets([]);
                    setTargetSheet('');
                    setTargetColumns([]);
                    setTargetColumn('');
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
    }; const handleSourceFileChange = (value) => {
        setSourceFile(value);
        setSourceSheet('');
        setSourceColumn('');
        setSourceColumns([]);
        if (value) {
            loadExcelInfo(value, 'source');
        }
    };

    const handleSourceSheetChange = (value) => {
        setSourceSheet(value);
        setSourceColumn('');
        if (value) {
            loadSheetColumns(sourceFile, value, 'source');
        }
    };

    const handleTargetFileChange = (value) => {
        setTargetFile(value);
        setTargetSheet('');
        setTargetColumn('');
        setTargetColumns([]);
        if (value) {
            loadExcelInfo(value, 'target');
        }
    };

    const handleTargetSheetChange = (value) => {
        setTargetSheet(value);
        setTargetColumn('');
        if (value) {
            loadSheetColumns(targetFile, value, 'target');
        }
    };

    const handleCompareData = async () => {
        if (!sourceFile || !sourceSheet || !targetFile || !targetSheet || !compareColumn) {
            message.error('Please fill all comparison fields');
            return;
        }

        try {
            setProcessing(true);
            setError(null);

            const requestData = {
                sourceFile,
                sourceSheet,
                sourceStartRow: sourceStartRow || 11,
                targetFile,
                targetSheet,
                targetStartRow: targetStartRow || 14,
                compareColumn,
                dataColumn,
            };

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
            const errorMsg = error.response?.data?.message || 'Failed to compare data';
            setError(errorMsg);
            message.error(errorMsg);
        } finally {
            setProcessing(false);
        }
    };

    const handleProcessData = async () => {
        if (!sourceFile || !sourceSheet || !sourceColumn || !targetFile || !targetSheet || !targetColumn) {
            message.error('Please fill all required fields');
            return;
        }

        if (sourceFile === targetFile && sourceSheet === targetSheet && sourceColumn === targetColumn) {
            message.error('Source and target cannot be the same');
            return;
        }

        try {
            setProcessing(true);
            setError(null);
            setResult(null);

            const requestData = {
                sourceFile,
                sourceSheet,
                sourceColumn,
                sourceStartRow: sourceStartRow || 11,
                targetFile,
                targetSheet,
                targetColumn,
                targetStartRow: targetStartRow || 14,
                compareColumn: compareColumn || '',
                dataColumn: dataColumn || sourceColumn,
            };

            const response = await axios.post('http://localhost:8080/insert-data', requestData);

            if (response.data.success) {
                setResult(response.data.data);
                message.success(response.data.message);
            } else {
                setError(response.data.message);
                message.error(response.data.message);
            }
        } catch (error) {
            const errorMsg = error.response?.data?.message || 'Failed to process data';
            setError(errorMsg);
            message.error(errorMsg);
        } finally {
            setProcessing(false);
        }
    }; const uploadProps = {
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
                            Support .xlsx files only (.xls not supported)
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
                <Card title="2. Configure Data Analysis & Transfer">
                    <Tabs defaultActiveKey="1">
                        <TabPane tab="📊 Data Analysis" key="1">
                            <Card type="inner" title="Setup Comparison Parameters">
                                <Row gutter={[16, 16]}>
                                    <Col xs={24} md={12}>
                                        <Text strong>Source File & Sheet:</Text>
                                        <Space direction="vertical" style={{ width: '100%' }}>
                                            <Select
                                                style={{ width: '100%' }}
                                                placeholder="Select source file"
                                                value={sourceFile}
                                                onChange={handleSourceFileChange}
                                            >
                                                {files.map(file => (
                                                    <Option key={file} value={file}>{file}</Option>
                                                ))}
                                            </Select>
                                            <Select
                                                style={{ width: '100%' }}
                                                placeholder="Select source sheet"
                                                value={sourceSheet}
                                                onChange={handleSourceSheetChange}
                                                disabled={!sourceFile}
                                            >
                                                {sourceSheets.map(sheet => (
                                                    <Option key={sheet} value={sheet}>{sheet}</Option>
                                                ))}
                                            </Select>
                                        </Space>
                                    </Col>
                                    <Col xs={24} md={12}>
                                        <Text strong>Target File & Sheet:</Text>
                                        <Space direction="vertical" style={{ width: '100%' }}>
                                            <Select
                                                style={{ width: '100%' }}
                                                placeholder="Select target file"
                                                value={targetFile}
                                                onChange={handleTargetFileChange}
                                            >
                                                {files.map(file => (
                                                    <Option key={file} value={file}>{file}</Option>
                                                ))}
                                            </Select>
                                            <Select
                                                style={{ width: '100%' }}
                                                placeholder="Select target sheet"
                                                value={targetSheet}
                                                onChange={handleTargetSheetChange}
                                                disabled={!targetFile}
                                            >
                                                {targetSheets.map(sheet => (
                                                    <Option key={sheet} value={sheet}>{sheet}</Option>
                                                ))}
                                            </Select>
                                        </Space>
                                    </Col>
                                </Row>

                                <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                                    <Col xs={24} md={8}>
                                        <Text strong>Compare Column (for matching):</Text>
                                        <Select
                                            style={{ width: '100%', marginTop: 8 }}
                                            placeholder="Column to compare between files"
                                            value={compareColumn}
                                            onChange={setCompareColumn}
                                            disabled={!sourceSheet || !targetSheet}
                                        >
                                            {sourceColumns.map(column => (
                                                <Option key={column} value={column}>{column}</Option>
                                            ))}
                                        </Select>
                                    </Col>
                                    <Col xs={24} md={8}>
                                        <Text strong>Source Start Row:</Text>
                                        <InputNumber
                                            style={{ width: '100%', marginTop: 8 }}
                                            min={1}
                                            value={sourceStartRow}
                                            onChange={setSourceStartRow}
                                            placeholder="Row 11 (default)"
                                        />
                                    </Col>
                                    <Col xs={24} md={8}>
                                        <Text strong>Target Start Row:</Text>
                                        <InputNumber
                                            style={{ width: '100%', marginTop: 8 }}
                                            min={1}
                                            value={targetStartRow}
                                            onChange={setTargetStartRow}
                                            placeholder="Row 14 (default)"
                                        />
                                    </Col>
                                </Row>

                                <div style={{ textAlign: 'center', marginTop: 24 }}>
                                    <Button
                                        type="primary"
                                        icon={<EyeOutlined />}
                                        onClick={handleCompareData}
                                        loading={processing}
                                        disabled={!sourceFile || !sourceSheet || !targetFile || !targetSheet || !compareColumn}
                                    >
                                        Analyze & Compare Data
                                    </Button>
                                </div>
                            </Card>
                        </TabPane>

                        <TabPane tab="🔄 Data Transfer" key="2">
                            <Row gutter={[24, 16]}>
                                {/* Source Configuration */}
                                <Col xs={24} lg={12}>
                                    <Card type="inner" title="📤 Source (From)" className="step-card">
                                        <div className="form-item">
                                            <Text strong>Select Source File:</Text>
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
                                            <Text strong>Select Source Sheet:</Text>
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
                                            <Text strong>Data Column (to copy):</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Choose data column"
                                                value={sourceColumn}
                                                onChange={setSourceColumn}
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
                                            <Text strong>Select Target File:</Text>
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
                                            <Text strong>Select Target Sheet:</Text>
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
                                            <Text strong>Target Column (destination):</Text>
                                            <Select
                                                style={{ width: '100%', marginTop: 8 }}
                                                placeholder="Choose target column"
                                                value={targetColumn}
                                                onChange={setTargetColumn}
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
                                    disabled={!sourceFile || !sourceSheet || !sourceColumn || !targetFile || !targetSheet || !targetColumn}
                                    className="process-button"
                                >
                                    {processing ? 'Processing Data...' : 'Start Data Transfer'}
                                </Button>
                            </div>
                        </TabPane>
                    </Tabs>
                </Card>                {/* Comparison Results */}
                {comparisonResult && (
                    <Card title="📋 Data Comparison Results" style={{ marginTop: 24 }}>
                        <Row gutter={[16, 16]}>
                            <Col xs={24} md={8}>
                                <Card type="inner" title="✅ Matched Data" size="small">
                                    <Text strong>{comparisonResult.matchedData?.length || 0} matches found</Text>
                                    {comparisonResult.matchedData?.length > 0 && (
                                        <Table
                                            size="small"
                                            dataSource={comparisonResult.matchedData.slice(0, 5)}
                                            columns={[
                                                { title: 'Compare Value', dataIndex: 'compareValue', key: 'compareValue' },
                                                { title: 'Source Row', dataIndex: 'sourceRow', key: 'sourceRow' },
                                                { title: 'Target Row', dataIndex: 'targetRow', key: 'targetRow' },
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
                                <Card type="inner" title="❌ Unmatched Source" size="small">
                                    <Text strong>{comparisonResult.unmatchedSource?.length || 0} unmatched</Text>
                                    {comparisonResult.unmatchedSource?.length > 0 && (
                                        <Table
                                            size="small"
                                            dataSource={comparisonResult.unmatchedSource.slice(0, 5)}
                                            columns={[
                                                { title: 'Value', dataIndex: 'value', key: 'value' },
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
                                <Card type="inner" title="❓ Unmatched Target" size="small">
                                    <Text strong>{comparisonResult.unmatchedTarget?.length || 0} unmatched</Text>
                                    {comparisonResult.unmatchedTarget?.length > 0 && (
                                        <Table
                                            size="small"
                                            dataSource={comparisonResult.unmatchedTarget.slice(0, 5)}
                                            columns={[
                                                { title: 'Value', dataIndex: 'value', key: 'value' },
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
                    <Alert
                        message="Data Transfer Completed Successfully!"
                        description={`Successfully inserted ${result.insertedRows} rows from ${sourceFile}:${sourceSheet} to ${targetFile}:${targetSheet}`}
                        type="success"
                        showIcon
                        style={{ marginTop: 24 }}
                    />
                )}

                {/* Error Section */}
                {error && (
                    <Alert
                        message="Data Transfer Failed"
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
