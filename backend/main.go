package main

import (
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/xuri/excelize/v2"
	"strconv"
)

// Helper function to copy file
func copyFile(src, dst string) error {
	sourceFile, err := os.Open(src)
	if err != nil {
		return err
	}
	defer sourceFile.Close()

	destFile, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer destFile.Close()

	_, err = io.Copy(destFile, sourceFile)
	if err != nil {
		return err
	}

	return destFile.Sync()
}

type ExcelInfo struct {
	FileName string   `json:"fileName"`
	Sheets   []string `json:"sheets"`
}

type SheetColumns struct {
	SheetName string   `json:"sheetName"`
	Columns   []string `json:"columns"`
}

type InsertRequest struct {
	SourceFile        string `json:"sourceFile"`
	SourceSheet       string `json:"sourceSheet"`
	SourceCompareColumn string `json:"sourceCompareColumn"` // Cột để so sánh ở file nguồn (VD: mã nhân viên)
	SourceDataColumn   string `json:"sourceDataColumn"`    // Cột dữ liệu cần lấy ở file nguồn
	SourceStartRow    int    `json:"sourceStartRow"`
	TargetFile        string `json:"targetFile"`
	TargetSheet       string `json:"targetSheet"`
	TargetCompareColumn string `json:"targetCompareColumn"` // Cột để so sánh ở file đích (VD: mã nhân viên)
	TargetDataColumn   string `json:"targetDataColumn"`    // Cột đích để insert dữ liệu vào
	TargetStartRow    int    `json:"targetStartRow"`
	
	// Optional secondary comparison columns
	SourceCompareColumn2 string `json:"sourceCompareColumn2,omitempty"` // Cột so sánh thứ 2 ở file nguồn (VD: họ tên)
	TargetCompareColumn2 string `json:"targetCompareColumn2,omitempty"` // Cột so sánh thứ 2 ở file đích (VD: họ tên)
}

type DataComparison struct {
	SourceData map[string][]CellData `json:"sourceData"`
	TargetData map[string][]CellData `json:"targetData"`
	MatchedData []MatchedRow         `json:"matchedData"`
	UnmatchedSource []CellData       `json:"unmatchedSource"`
	UnmatchedTarget []CellData       `json:"unmatchedTarget"`
}

type CellData struct {
	Row       int    `json:"row"`
	Value     string `json:"value"`
	DataValue    string `json:"dataValue"`
}


type MatchedRow struct {
	SourceRow   int    `json:"sourceRow"`
	TargetRow   int    `json:"targetRow"`
	CompareValue string `json:"compareValue"`
	DataValue    string `json:"dataValue"`
}

type ApiResponse struct {
	Success bool        `json:"success"`
	Message string      `json:"message"`
	Data    interface{} `json:"data,omitempty"`
}

func main() {
	r := gin.Default()

	// CORS configuration - more permissive
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:3000", "http://127.0.0.1:3000"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization", "Content-Length"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * 60 * 60, // 12 hours
	}))

	// Set max multipart memory (32 MB)
	r.MaxMultipartMemory = 32 << 20 // 32 MiB

	// Create uploads directory if it doesn't exist
	if err := os.MkdirAll("uploads", 0755); err != nil {
		fmt.Printf("Error creating uploads directory: %v\n", err)
	}

	// Routes
	r.POST("/upload", uploadFile)
	r.GET("/excel-info/:filename", getExcelInfo)
	r.GET("/sheet-columns/:filename/:sheetname", getSheetColumns)
	r.POST("/compare-data", compareData)
	r.POST("/insert-data", insertDataPythonNew)
	r.GET("/download/:filename", downloadFile)
	r.GET("/files", listFiles)
	r.DELETE("/file/:filename", deleteFile)

	fmt.Println("Server starting on :8080")
	r.Run(":8080")
}

func uploadFile(c *gin.Context) {
	fmt.Printf("Upload request received. Method: %s, ContentType: %s\n", c.Request.Method, c.GetHeader("Content-Type"))
	
	// Handle preflight
	if c.Request.Method == "OPTIONS" {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "POST, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type")
		c.Status(200)
		return
	}

	file, err := c.FormFile("file")
	if err != nil {
		fmt.Printf("Error getting form file: %v\n", err)
		c.JSON(http.StatusBadRequest, ApiResponse{
			Success: false,
			Message: "No file uploaded or form data error: " + err.Error(),
		})
		return
	}

	fmt.Printf("File received: %s, Size: %d bytes\n", file.Filename, file.Size)

	// Check file extension
	filename := strings.ToLower(file.Filename)
	if !strings.HasSuffix(filename, ".xlsx") && !strings.HasSuffix(filename, ".xls") {
		c.JSON(http.StatusBadRequest, ApiResponse{
			Success: false,
			Message: "Only Excel files (.xlsx, .xls) are allowed",
		})
		return
	}

	// Check file size (50MB limit)
	if file.Size > 50*1024*1024 {
		c.JSON(http.StatusBadRequest, ApiResponse{
			Success: false,
			Message: "File size too large. Maximum 50MB allowed.",
		})
		return
	}

	// Ensure uploads directory exists
	uploadsDir := "uploads"
	if err := os.MkdirAll(uploadsDir, 0755); err != nil {
		fmt.Printf("Error creating uploads directory: %v\n", err)
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to create uploads directory",
		})
		return
	}

	// Save file
	dst := filepath.Join(uploadsDir, file.Filename)
	fmt.Printf("Saving file to: %s\n", dst)
	
	if err := c.SaveUploadedFile(file, dst); err != nil {
		fmt.Printf("Error saving file: %v\n", err)
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to save file: " + err.Error(),
		})
		return
	}

	fmt.Printf("File saved successfully: %s\n", file.Filename)
	c.JSON(http.StatusOK, ApiResponse{
		Success: true,
		Message: "File uploaded successfully",
		Data:    map[string]string{"filename": file.Filename},
	})
}

func getExcelInfo(c *gin.Context) {
	filename := c.Param("filename")
	fmt.Printf("Received request for Excel info: %s\n", filename)
	
	// Try URL decoding the filename
	decodedFilename, err := url.QueryUnescape(filename)
	if err != nil {
		decodedFilename = filename // fallback to original
	}
	
	// Try multiple variations of the filename
	possiblePaths := []string{
		filepath.Join("uploads", filename),
		filepath.Join("uploads", decodedFilename),
		filepath.Join("uploads", strings.ReplaceAll(filename, "+", " ")),
		filepath.Join("uploads", strings.ReplaceAll(decodedFilename, "+", " ")),
	}
	
	var filePath string
	var fileExists bool
	
	for _, path := range possiblePaths {
		if _, err := os.Stat(path); err == nil {
			filePath = path
			fileExists = true
			fmt.Printf("Found file at: %s\n", path)
			break
		}
	}
	
	if !fileExists {
		fmt.Printf("File not found. Tried paths: %v\n", possiblePaths)
		c.JSON(http.StatusNotFound, ApiResponse{
			Success: false,
			Message: "File not found",
		})
		return
	}

	// Check if it's an old Excel format (.xls)
	if strings.HasSuffix(strings.ToLower(filePath), ".xls") {
		c.JSON(http.StatusBadRequest, ApiResponse{
			Success: false,
			Message: "Old Excel format (.xls) is not supported. Please convert to .xlsx format first.",
		})
		return
	}

	fmt.Printf("Attempting to read Excel info from: %s\n", filePath)
	
	// Use defer with recover to handle panics
	defer func() {
		if r := recover(); r != nil {
			fmt.Printf("Recovered from panic: %v\n", r)
			c.JSON(http.StatusInternalServerError, ApiResponse{
				Success: false,
				Message: "Failed to read Excel file. The file may be corrupted or in unsupported format.",
			})
		}
	}()
	
	f, err := excelize.OpenFile(filePath)
	if err != nil {
		fmt.Printf("Error opening Excel file: %v\n", err)
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to open Excel file: " + err.Error(),
		})
		return
	}
	defer func() {
		if f != nil {
			f.Close()
		}
	}()

	sheets := f.GetSheetList()
	
	c.JSON(http.StatusOK, ApiResponse{
		Success: true,
		Message: "Excel info retrieved successfully",
		Data: ExcelInfo{
			FileName: filename,
			Sheets:   sheets,
		},
	})
}

func getSheetColumns(c *gin.Context) {
	filename := c.Param("filename")
	sheetName := c.Param("sheetname")
	fmt.Printf("Received request for sheet columns: %s, sheet: %s\n", filename, sheetName)
	
	// Try URL decoding the filename
	decodedFilename, err := url.QueryUnescape(filename)
	if err != nil {
		decodedFilename = filename // fallback to original
	}
	
	// Try multiple variations of the filename
	possiblePaths := []string{
		filepath.Join("uploads", filename),
		filepath.Join("uploads", decodedFilename),
		filepath.Join("uploads", strings.ReplaceAll(filename, "+", " ")),
		filepath.Join("uploads", strings.ReplaceAll(decodedFilename, "+", " ")),
	}
	
	var filePath string
	var fileExists bool
	
	for _, path := range possiblePaths {
		if _, err := os.Stat(path); err == nil {
			filePath = path
			fileExists = true
			fmt.Printf("Found file at: %s\n", path)
			break
		}
	}
	
	if !fileExists {
		fmt.Printf("File not found. Tried paths: %v\n", possiblePaths)
		c.JSON(http.StatusNotFound, ApiResponse{
			Success: false,
			Message: "File not found",
		})
		return
	}

	// Check if it's an old Excel format (.xls)
	if strings.HasSuffix(strings.ToLower(filePath), ".xls") {
		c.JSON(http.StatusBadRequest, ApiResponse{
			Success: false,
			Message: "Old Excel format (.xls) is not supported. Please convert to .xlsx format first.",
		})
		return
	}

	// Use defer with recover to handle panics
	defer func() {
		if r := recover(); r != nil {
			fmt.Printf("Recovered from panic in getSheetColumns: %v\n", r)
			c.JSON(http.StatusInternalServerError, ApiResponse{
				Success: false,
				Message: "Failed to read Excel file. The file may be corrupted or in unsupported format.",
			})
		}
	}()
	
	f, err := excelize.OpenFile(filePath)
	if err != nil {
		fmt.Printf("Error opening Excel file: %v\n", err)
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to open Excel file: " + err.Error(),
		})
		return
	}
	defer func() {
		if f != nil {
			f.Close()
		}
	}()

	// URL decode the sheet name
	decodedSheetName, err := url.QueryUnescape(sheetName)
	if err != nil {
		fmt.Printf("Error decoding sheet name %s: %v\n", sheetName, err)
		decodedSheetName = sheetName // fallback to original
	}

	// Use enhanced header detection to find actual column headers
	headerResult, err := getSheetColumnsEnhanced(f, decodedSheetName)
	if err != nil {
		fmt.Printf("Error detecting headers in sheet %s: %v\n", decodedSheetName, err)
		c.JSON(http.StatusBadRequest, ApiResponse{
			Success: false,
			Message: "Failed to detect headers: " + err.Error(),
		})
		return
	}

	fmt.Printf("Successfully detected %d columns from sheet: %s (header row: %d, data starts: %d)\n", 
		len(headerResult.Columns), decodedSheetName, headerResult.HeaderRow, headerResult.DataStartRow)
	c.JSON(http.StatusOK, ApiResponse{
		Success: true,
		Message: "Sheet columns retrieved successfully",
		Data: SheetColumns{
			SheetName: decodedSheetName,
			Columns:   headerResult.Columns,
		},
	})
}

// Helper function to normalize values for comparison
func normalizeValue(value string) string {
	value = strings.TrimSpace(value)
	if value == "" {
		return ""
	}
	
	// Try to handle numeric values like Python normalize_value
	if strings.Contains(value, ".") {
		if floatVal, err := strconv.ParseFloat(value, 64); err == nil {
			// Check if it's a whole number (like 399892934.0)
			if floatVal == float64(int64(floatVal)) {
				return strconv.FormatInt(int64(floatVal), 10)
			}
			// Remove trailing zeros for decimal numbers
			formatted := strconv.FormatFloat(floatVal, 'f', -1, 64)
			return formatted
		}
	}
	
	return value
}

func compareData(c *gin.Context) {
	var req InsertRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, ApiResponse{
			Success: false,
			Message: "Invalid request format: " + err.Error(),
		})
		return
	}

	// Validate required fields
	if req.SourceFile == "" || req.TargetFile == "" || req.SourceCompareColumn == "" || req.TargetCompareColumn == "" {
		c.JSON(http.StatusBadRequest, ApiResponse{
			Success: false,
			Message: "Missing required fields: sourceFile, targetFile, sourceCompareColumn, targetCompareColumn",
		})
		return
	}

	// Set default values
	if req.SourceStartRow == 0 {
		req.SourceStartRow = 2 // Default to row 2 (skip header)
	}
	if req.TargetStartRow == 0 {
		req.TargetStartRow = 2 // Default to row 2 (skip header)
	}

	// Open source file
	sourceFile := filepath.Join("uploads", req.SourceFile)
	srcF, err := excelize.OpenFile(sourceFile)
	if err != nil {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to open source file: " + err.Error(),
		})
		return
	}
	defer srcF.Close()

	// Open target file
	targetFile := filepath.Join("uploads", req.TargetFile)
	tgtF, err := excelize.OpenFile(targetFile)
	if err != nil {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to open target file: " + err.Error(),
		})
		return
	}
	defer tgtF.Close()

	// Extract column letters
	sourceCompareCol := extractColumnLetter(req.SourceCompareColumn)
	sourceDataCol := extractColumnLetter(req.SourceDataColumn)
	targetCompareCol := extractColumnLetter(req.TargetCompareColumn)
	
	// Read source data starting from specified row
	sourceRows, err := srcF.GetRows(req.SourceSheet)
	if err != nil {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to read source sheet: " + err.Error(),
		})
		return
	}

	// Read target data starting from specified row
	targetRows, err := tgtF.GetRows(req.TargetSheet)
	if err != nil {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to read target sheet: " + err.Error(),
		})
		return
	}

	sourceCompareColIndex := columnToIndex(sourceCompareCol)
	sourceDataColIndex := columnToIndex(sourceDataCol)
	targetCompareColIndex := columnToIndex(targetCompareCol)
	
	// Handle secondary comparison columns
	var sourceCompareColIndex2, targetCompareColIndex2 int = -1, -1
	if req.SourceCompareColumn2 != "" {
		sourceCompareCol2 := extractColumnLetter(req.SourceCompareColumn2)
		sourceCompareColIndex2 = columnToIndex(sourceCompareCol2)
		fmt.Printf("Secondary source compare column: %s (index %d)\n", sourceCompareCol2, sourceCompareColIndex2)
	}
	if req.TargetCompareColumn2 != "" {
		targetCompareCol2 := extractColumnLetter(req.TargetCompareColumn2)
		targetCompareColIndex2 = columnToIndex(targetCompareCol2)
		fmt.Printf("Secondary target compare column: %s (index %d)\n", targetCompareCol2, targetCompareColIndex2)
	}

	// Build source data map: mã nhân viên -> {row, data_value}
	sourceDataMap := make(map[string]CellData)
	sourceDataMap2 := make(map[string]CellData) // For secondary column
	fmt.Printf("Reading source data from column %s (index %d) and data from column %s (index %d)\n", 
		sourceCompareCol, sourceCompareColIndex, sourceDataCol, sourceDataColIndex)
	
	for i := req.SourceStartRow - 1; i < len(sourceRows); i++ {
		// Primary comparison column
		if sourceCompareColIndex < len(sourceRows[i]) && sourceRows[i][sourceCompareColIndex] != "" {
			compareValue := normalizeValue(sourceRows[i][sourceCompareColIndex])
			dataValue := ""
			if sourceDataColIndex < len(sourceRows[i]) {
				dataValue = strings.TrimSpace(sourceRows[i][sourceDataColIndex])
			}
			
			if compareValue != "" {
				cellData := CellData{
					Row:       i + 1,
					Value:     compareValue,
					DataValue: dataValue,
				}
				sourceDataMap[compareValue] = cellData
				fmt.Printf("Source Primary: Row %d, Compare Value: %s, Data Value: %s\n", i+1, compareValue, dataValue)
			}
		}
		
		// Secondary comparison column
		if sourceCompareColIndex2 >= 0 && sourceCompareColIndex2 < len(sourceRows[i]) && sourceRows[i][sourceCompareColIndex2] != "" {
			compareValue2 := normalizeValue(sourceRows[i][sourceCompareColIndex2])
			dataValue := ""
			if sourceDataColIndex < len(sourceRows[i]) {
				dataValue = strings.TrimSpace(sourceRows[i][sourceDataColIndex])
			}
			
			if compareValue2 != "" {
				cellData := CellData{
					Row:       i + 1,
					Value:     compareValue2,
					DataValue: dataValue,
				}
				sourceDataMap2[compareValue2] = cellData
				fmt.Printf("Source Secondary: Row %d, Compare Value: %s, Data Value: %s\n", i+1, compareValue2, dataValue)
			}
		}
	}

	// Build target data map: mã nhân viên -> row number
	targetDataMap := make(map[string]CellData)
	targetDataMap2 := make(map[string]CellData) // For secondary column
	fmt.Printf("Reading target data from column %s (index %d)\n", targetCompareCol, targetCompareColIndex)
	
	for i := req.TargetStartRow - 1; i < len(targetRows); i++ {
		// Primary comparison column
		if targetCompareColIndex < len(targetRows[i]) && targetRows[i][targetCompareColIndex] != "" {
			compareValue := normalizeValue(targetRows[i][targetCompareColIndex])
			
			if compareValue != "" {
				cellData := CellData{
					Row:   i + 1,
					Value: compareValue,
				}
				targetDataMap[compareValue] = cellData
				fmt.Printf("Target Primary: Row %d, Compare Value: %s\n", i+1, compareValue)
			}
		}
		
		// Secondary comparison column
		if targetCompareColIndex2 >= 0 && targetCompareColIndex2 < len(targetRows[i]) && targetRows[i][targetCompareColIndex2] != "" {
			compareValue2 := normalizeValue(targetRows[i][targetCompareColIndex2])
			
			if compareValue2 != "" {
				cellData := CellData{
					Row:   i + 1,
					Value: compareValue2,
				}
				targetDataMap2[compareValue2] = cellData
				fmt.Printf("Target Secondary: Row %d, Compare Value: %s\n", i+1, compareValue2)
			}
		}
	}

	// Find matches between source and target using OR logic
	var matchedData []MatchedRow
	var unmatchedSource []CellData
	var unmatchedTarget []CellData
	matchedTargetRows := make(map[int]bool) // Track which target rows have been matched

	// Find matched data from primary columns
	for compareValue, sourceItem := range sourceDataMap {
		if targetItem, exists := targetDataMap[compareValue]; exists {
			// Primary match found
			matchedData = append(matchedData, MatchedRow{
				SourceRow:    sourceItem.Row,
				TargetRow:    targetItem.Row,
				CompareValue: compareValue,
				DataValue:    sourceItem.DataValue,
			})
			matchedTargetRows[targetItem.Row] = true
			fmt.Printf("PRIMARY MATCH: %s - Source row %d -> Target row %d, Data: %s\n", 
				compareValue, sourceItem.Row, targetItem.Row, sourceItem.DataValue)
		}
	}
	
	// Find matches from secondary columns (only for unmatched sources)
	for compareValue, sourceItem := range sourceDataMap2 {
		if targetItem, exists := targetDataMap2[compareValue]; exists && !matchedTargetRows[targetItem.Row] {
			// Secondary match found (and target row not already matched)
			matchedData = append(matchedData, MatchedRow{
				SourceRow:    sourceItem.Row,
				TargetRow:    targetItem.Row,
				CompareValue: compareValue,
				DataValue:    sourceItem.DataValue,
			})
			matchedTargetRows[targetItem.Row] = true
			fmt.Printf("SECONDARY MATCH: %s - Source row %d -> Target row %d, Data: %s\n", 
				compareValue, sourceItem.Row, targetItem.Row, sourceItem.DataValue)
		}
	}
	
	// Find unmatched source items (combine both maps)
	allSourceValues := make(map[string]CellData)
	for k, v := range sourceDataMap {
		allSourceValues[k] = v
	}
	for k, v := range sourceDataMap2 {
		if _, exists := allSourceValues[k]; !exists { // Avoid duplicates
			allSourceValues[k] = v
		}
	}
	
	for _, sourceItem := range allSourceValues {
		found := false
		// Check if this source value matched in either primary or secondary
		for _, matched := range matchedData {
			if matched.SourceRow == sourceItem.Row {
				found = true
				break
			}
		}
		if !found {
			unmatchedSource = append(unmatchedSource, sourceItem)
		}
	}

	// Find unmatched target items (có ở target nhưng không có ở source)
	allTargetValues := make(map[string]CellData)
	for k, v := range targetDataMap {
		allTargetValues[k] = v
	}
	for k, v := range targetDataMap2 {
		if _, exists := allTargetValues[k]; !exists { // Avoid duplicates
			allTargetValues[k] = v
		}
	}
	
	for _, targetItem := range allTargetValues {
		if !matchedTargetRows[targetItem.Row] {
			unmatchedTarget = append(unmatchedTarget, targetItem)
		}
	}

	comparison := DataComparison{
		SourceData:      map[string][]CellData{}, // Simplify for response
		TargetData:      map[string][]CellData{}, // Simplify for response
		MatchedData:     matchedData,
		UnmatchedSource: unmatchedSource,
		UnmatchedTarget: unmatchedTarget,
	}

	secondaryInfo := ""
	if req.SourceCompareColumn2 != "" || req.TargetCompareColumn2 != "" {
		secondaryInfo = " (using primary + secondary columns)"
	}
	
	fmt.Printf("Comparison completed: %d matches, %d unmatched source, %d unmatched target%s\n", 
		len(matchedData), len(unmatchedSource), len(unmatchedTarget), secondaryInfo)

	c.JSON(http.StatusOK, ApiResponse{
		Success: true,
		Message: fmt.Sprintf("Comparison completed%s. Found %d matches, %d unmatched source, %d unmatched target", 
			secondaryInfo, len(matchedData), len(unmatchedSource), len(unmatchedTarget)),
		Data:    comparison,
	})
}

func insertData(c *gin.Context) {
	var req InsertRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, ApiResponse{
			Success: false,
			Message: "Invalid request format: " + err.Error(),
		})
		return
	}

	// Validate required fields
	if req.SourceFile == "" || req.TargetFile == "" || req.SourceCompareColumn == "" || req.TargetCompareColumn == "" || req.SourceDataColumn == "" || req.TargetDataColumn == "" {
		c.JSON(http.StatusBadRequest, ApiResponse{
			Success: false,
			Message: "Missing required fields",
		})
		return
	}

	// Set default values
	if req.SourceStartRow == 0 {
		req.SourceStartRow = 2
	}
	if req.TargetStartRow == 0 {
		req.TargetStartRow = 2
	}

	// Open source file
	sourceFile := filepath.Join("uploads", req.SourceFile)
	srcF, err := excelize.OpenFile(sourceFile)
	if err != nil {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to open source file: " + err.Error(),
		})
		return
	}
	defer srcF.Close()

	// Create a working copy of target file to preserve original formatting
	timestamp := fmt.Sprintf("%d", time.Now().Unix())
	updatedFileName := fmt.Sprintf("%s_updated_%s%s",
		strings.TrimSuffix(req.TargetFile, filepath.Ext(req.TargetFile)),
		timestamp,
		filepath.Ext(req.TargetFile))
	updatedFilePath := filepath.Join("uploads", updatedFileName)
	
	// Copy original target file to working copy
	targetFile := filepath.Join("uploads", req.TargetFile)
	if err := copyFile(targetFile, updatedFilePath); err != nil {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to create working copy: " + err.Error(),
		})
		return
	}
	
	// Open the working copy for editing
	tgtF, err := excelize.OpenFile(updatedFilePath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to open working copy: " + err.Error(),
		})
		return
	}
	defer tgtF.Close()

	// Extract column letters
	sourceCompareColLetter := extractColumnLetter(req.SourceCompareColumn)
	sourceDataColLetter := extractColumnLetter(req.SourceDataColumn)
	targetCompareColLetter := extractColumnLetter(req.TargetCompareColumn)
	targetDataColLetter := extractColumnLetter(req.TargetDataColumn)

	// Read data from both files
	sourceRows, err := srcF.GetRows(req.SourceSheet)
	if err != nil {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to read source sheet: " + err.Error(),
		})
		return
	}

	targetRows, err := tgtF.GetRows(req.TargetSheet)
	if err != nil {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to read target sheet: " + err.Error(),
		})
		return
	}

	sourceCompareColIndex := columnToIndex(sourceCompareColLetter)
	sourceDataColIndex := columnToIndex(sourceDataColLetter)
	targetCompareColIndex := columnToIndex(targetCompareColLetter)

	// Build source data map: mã nhân viên -> data value
	sourceDataMap := make(map[string]string)
	fmt.Printf("Building source data map from compare column %s and data column %s\n", 
		sourceCompareColLetter, sourceDataColLetter)
	
	for i := req.SourceStartRow - 1; i < len(sourceRows); i++ {
		if sourceCompareColIndex < len(sourceRows[i]) && sourceDataColIndex < len(sourceRows[i]) {
			compareValue := strings.TrimSpace(sourceRows[i][sourceCompareColIndex])
			dataValue := strings.TrimSpace(sourceRows[i][sourceDataColIndex])
			
			if compareValue != "" && dataValue != "" {
				sourceDataMap[compareValue] = dataValue
				fmt.Printf("Source mapping: %s -> %s (row %d)\n", compareValue, dataValue, i+1)
			}
		}
	}

	// Build target row mapping: mã nhân viên -> row number
	targetRowMap := make(map[string]int)
	fmt.Printf("Building target row map from compare column %s\n", targetCompareColLetter)
	
	for i := req.TargetStartRow - 1; i < len(targetRows); i++ {
		if targetCompareColIndex < len(targetRows[i]) {
			compareValue := strings.TrimSpace(targetRows[i][targetCompareColIndex])
			if compareValue != "" {
				targetRowMap[compareValue] = i + 1 // Store 1-based row number
				fmt.Printf("Target mapping: %s -> row %d\n", compareValue, i+1)
			}
		}
	}

	// Insert data from source file based on matching employee codes
	insertedCount := 0
	matchedCount := 0
	
	fmt.Printf("Starting data insertion process...\n")
	
	for compareValue, dataValue := range sourceDataMap {
		if targetRow, exists := targetRowMap[compareValue]; exists {
			// Found matching employee code, insert data into target file
			cellAddr := fmt.Sprintf("%s%d", targetDataColLetter, targetRow)
			
			fmt.Printf("Inserting data: %s at %s (employee code: %s)\n", dataValue, cellAddr, compareValue)
			
			// Set the cell value without any style manipulation to avoid XML corruption
			err = tgtF.SetCellValue(req.TargetSheet, cellAddr, dataValue)
			if err != nil {
				fmt.Printf("Error inserting data at %s: %v\n", cellAddr, err)
				continue
			}
			
			insertedCount++
			matchedCount++
		} else {
			fmt.Printf("No match found for employee code: %s\n", compareValue)
		}
	}

	// Save with minimal changes to preserve original file structure
	// Use SaveAs to create a new file instead of overwriting
	if err := tgtF.SaveAs(updatedFilePath); err != nil {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to save updated target file: " + err.Error(),
		})
		return
	}

	fmt.Printf("Data insertion completed. Matched: %d, Inserted: %d\n", matchedCount, insertedCount)

	c.JSON(http.StatusOK, ApiResponse{
		Success: true,
		Message: fmt.Sprintf("Successfully updated target file with %d matched employees and %d data entries inserted", matchedCount, insertedCount),
		Data: map[string]interface{}{
			"matchedRows":     matchedCount,
			"insertedRows":    insertedCount,
			"updatedFileName": updatedFileName,
			"downloadUrl":     "/download/" + updatedFileName,
		},
	})
}

func downloadFile(c *gin.Context) {
	filename := c.Param("filename")
	fmt.Printf("Download request for file: %s\n", filename)
	
	// Try URL decoding the filename
	decodedFilename, err := url.QueryUnescape(filename)
	if err != nil {
		decodedFilename = filename // fallback to original
	}
	
	// Try multiple variations of the filename
	possiblePaths := []string{
		filepath.Join("uploads", filename),
		filepath.Join("uploads", decodedFilename),
		filepath.Join("uploads", strings.ReplaceAll(filename, "+", " ")),
		filepath.Join("uploads", strings.ReplaceAll(decodedFilename, "+", " ")),
	}
	
	var filePath string
	var fileExists bool
	
	for _, path := range possiblePaths {
		if _, err := os.Stat(path); err == nil {
			filePath = path
			fileExists = true
			fmt.Printf("Found file for download at: %s\n", path)
			break
		}
	}
	
	if !fileExists {
		fmt.Printf("File not found for download. Tried paths: %v\n", possiblePaths)
		c.JSON(http.StatusNotFound, ApiResponse{
			Success: false,
			Message: "File not found",
		})
		return
	}

	// Set headers for file download
	c.Header("Content-Description", "File Transfer")
	c.Header("Content-Transfer-Encoding", "binary")
	c.Header("Content-Disposition", "attachment; filename="+filename)
	c.Header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
	
	c.File(filePath)
}

func listFiles(c *gin.Context) {
	files, err := os.ReadDir("uploads")
	if err != nil {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to read uploads directory",
		})
		return
	}

	fileList := make([]string, 0)
	for _, file := range files {
		if !file.IsDir() && (strings.HasSuffix(strings.ToLower(file.Name()), ".xlsx") || 
			strings.HasSuffix(strings.ToLower(file.Name()), ".xls")) {
			fileList = append(fileList, file.Name())
		}
	}

	c.JSON(http.StatusOK, ApiResponse{
		Success: true,
		Message: "Files listed successfully",
		Data:    fileList,
	})
}

func deleteFile(c *gin.Context) {
	filename := c.Param("filename")
	fmt.Printf("Received filename for deletion: %s\n", filename)
	
	// First, try the original filename (as received)
	filePath := filepath.Join("uploads", filename)
	fmt.Printf("Attempting to delete file: %s\n", filePath)
	
	// Check if file exists with original name
	if _, err := os.Stat(filePath); err == nil {
		// File exists with original name
		if err := os.Remove(filePath); err != nil {
			fmt.Printf("Failed to delete file %s: %v\n", filePath, err)
			c.JSON(http.StatusInternalServerError, ApiResponse{
				Success: false,
				Message: "Failed to delete file: " + err.Error(),
			})
			return
		}
		fmt.Printf("File deleted successfully: %s\n", filename)
		c.JSON(http.StatusOK, ApiResponse{
			Success: true,
			Message: "File deleted successfully",
		})
		return
	}
	
	// If not found, try URL decoded version
	decodedFilename, err := url.QueryUnescape(filename)
	if err != nil {
		fmt.Printf("Error decoding filename %s: %v\n", filename, err)
		decodedFilename = filename // fallback to original
	}
	
	decodedPath := filepath.Join("uploads", decodedFilename)
	fmt.Printf("Attempting to delete decoded file: %s\n", decodedPath)
	
	if _, err := os.Stat(decodedPath); err == nil {
		if err := os.Remove(decodedPath); err != nil {
			fmt.Printf("Failed to delete decoded file %s: %v\n", decodedPath, err)
			c.JSON(http.StatusInternalServerError, ApiResponse{
				Success: false,
				Message: "Failed to delete file: " + err.Error(),
			})
			return
		}
		fmt.Printf("Decoded file deleted successfully: %s\n", decodedFilename)
		c.JSON(http.StatusOK, ApiResponse{
			Success: true,
			Message: "File deleted successfully",
		})
		return
	}
	
	// File not found with either name, list available files for debugging
	fmt.Printf("File not found with either name. Available files:\n")
	if files, err := os.ReadDir("uploads"); err == nil {
		for _, file := range files {
			if !file.IsDir() {
				fmt.Printf("  - %s\n", file.Name())
			}
		}
	}
	
	c.JSON(http.StatusNotFound, ApiResponse{
		Success: false,
		Message: "File not found: " + filename,
	})
}

// Helper functions
func indexToColumn(index int) string {
	column := ""
	for index >= 0 {
		column = string(rune('A'+index%26)) + column
		index = index/26 - 1
	}
	return column
}

func columnToIndex(column string) int {
	index := 0
	for i, r := range column {
		index = index*26 + int(r-'A') + 1
		if i == len(column)-1 {
			index--
		}
	}
	return index
}

func extractColumnLetter(columnStr string) string {
	// Extract column letter from string like "Header Name (Column A)"
	start := strings.LastIndex(columnStr, "(Column ")
	if start == -1 {
		return "A" // default
	}
	end := strings.LastIndex(columnStr, ")")
	if end == -1 || end <= start+8 {
		return "A"
	}
	return columnStr[start+8 : end]
}
