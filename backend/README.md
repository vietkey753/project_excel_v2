# Excel Processor Backend

## Requirements

- Go 1.21+
- Gin Web Framework
- Excelize library for Excel processing

## Setup

1. Install dependencies:

```bash
go mod init excel-processor
go mod tidy
```

2. Run the server:

```bash
go run main.go
```

The server will start on port 8080.

## API Endpoints

### Upload File

- **POST** `/upload`
- Upload an Excel file to the server
- Form data: `file` (multipart/form-data)

### Get Excel Info

- **GET** `/excel-info/:filename`
- Get list of sheets in an Excel file

### Get Sheet Columns

- **GET** `/sheet-columns/:filename/:sheetname`
- Get column headers of a specific sheet

### Insert Data

- **POST** `/insert-data`
- Insert data from source column to target column
- Body: JSON with sourceFile, sourceSheet, sourceColumn, targetFile, targetSheet, targetColumn

### List Files

- **GET** `/files`
- Get list of uploaded Excel files

### Delete File

- **DELETE** `/file/:filename`
- Delete an uploaded file

## Directory Structure

```
backend/
├── main.go          # Main server file
├── go.mod           # Go module file
├── go.sum           # Go dependencies
└── uploads/         # Uploaded Excel files
```
