# Excel Data Processor Frontend

## Overview

React.js frontend application for the Excel Data Processor. Allows users to upload Excel files, select sheets and columns, and transfer data between files.

## Features

- 📁 File upload with drag & drop support
- 📊 Excel file analysis (sheets, columns)
- 🔄 Data transfer between Excel files
- 🎨 Modern UI with Ant Design components
- ⚡ Real-time processing feedback

## Requirements

- Node.js 16+
- npm or yarn

## Setup

1. Install dependencies:

```bash
npm install
```

2. Start development server:

```bash
npm start
```

The app will open at http://localhost:3000

## Build for Production

```bash
npm run build
```

## Features Overview

### 1. File Upload

- Drag & drop Excel files (.xlsx, .xls)
- File management (view, delete uploaded files)
- Real-time upload feedback

### 2. Data Configuration

- **Source Selection**: Choose file → sheet → column
- **Target Selection**: Choose file → sheet → column
- Dynamic column loading based on Excel headers

### 3. Data Transfer

- Transfer data from source column to target column
- Automatic row detection and insertion
- Processing progress and result feedback

## Components Structure

```
src/
├── App.js           # Main application component
├── index.js         # React DOM rendering
├── index.css        # Global styles and components
└── ...
```

## API Integration

The frontend communicates with the Go backend through the following endpoints:

- `POST /upload` - Upload Excel files
- `GET /files` - List uploaded files
- `GET /excel-info/:filename` - Get file sheets
- `GET /sheet-columns/:filename/:sheetname` - Get sheet columns
- `POST /insert-data` - Process data transfer
- `DELETE /file/:filename` - Delete file

## Technologies Used

- React 18
- Ant Design (UI Components)
- Axios (HTTP Client)
- React Dropzone (File Upload)
