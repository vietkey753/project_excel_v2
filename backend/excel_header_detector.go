package main

import (
	"fmt"
	"strings"
	"github.com/xuri/excelize/v2"
)

// HeaderDetectionResult holds information about detected headers
type HeaderDetectionResult struct {
	HeaderRow   int      `json:"header_row"`
	Columns     []string `json:"columns"`
	HasData     bool     `json:"has_data"`
	DataStartRow int     `json:"data_start_row"`
}

// detectHeaders analyzes an Excel sheet to find the actual header row
func detectHeaders(f *excelize.File, sheetName string) (*HeaderDetectionResult, error) {
	rows, err := f.GetRows(sheetName)
	if err != nil {
		return nil, fmt.Errorf("failed to read sheet: %v", err)
	}
	
	if len(rows) == 0 {
		return nil, fmt.Errorf("sheet is empty")
	}

	// Strategy: Look for the row with the most non-empty cells that looks like headers
	bestHeaderRow := 0
	maxNonEmptyCells := 0
	bestColumns := make([]string, 0)
	
	// Scan first 20 rows to find headers
	maxRowsToScan := len(rows)
	if maxRowsToScan > 20 {
		maxRowsToScan = 20
	}
	
	for rowIndex := 0; rowIndex < maxRowsToScan; rowIndex++ {
		row := rows[rowIndex]
		nonEmptyCount := 0
		hasHeaderLikeContent := false
		
		// Count non-empty cells and check for header-like content
		for _, cell := range row {
			cellValue := strings.TrimSpace(cell)
			if cellValue != "" && cellValue != "None" {
				nonEmptyCount++
				// Look for typical header keywords in Vietnamese and English
				lowerCell := strings.ToLower(cellValue)
				if strings.Contains(lowerCell, "tên") || 
				   strings.Contains(lowerCell, "họ") ||
				   strings.Contains(lowerCell, "mã") ||
				   strings.Contains(lowerCell, "số") ||
				   strings.Contains(lowerCell, "ngày") ||
				   strings.Contains(lowerCell, "địa chỉ") ||
				   strings.Contains(lowerCell, "stt") ||
				   strings.Contains(lowerCell, "name") ||
				   strings.Contains(lowerCell, "code") ||
				   strings.Contains(lowerCell, "date") ||
				   strings.Contains(lowerCell, "id") {
					hasHeaderLikeContent = true
				}
			}
		}
		
		// Prefer rows with header-like content and many non-empty cells
		if hasHeaderLikeContent && nonEmptyCount >= 3 {
			bestHeaderRow = rowIndex
			bestColumns = make([]string, 0)
			for i, cell := range row {
				columnName := strings.TrimSpace(cell)
				if columnName == "" || columnName == "None" {
					columnName = fmt.Sprintf("Column %s", indexToColumn(i))
				}
				fullColumnName := fmt.Sprintf("%s (Column %s)", columnName, indexToColumn(i))
				bestColumns = append(bestColumns, fullColumnName)
			}
			break
		} else if nonEmptyCount > maxNonEmptyCells {
			maxNonEmptyCells = nonEmptyCount
			bestHeaderRow = rowIndex
			bestColumns = make([]string, 0)
			for i, cell := range row {
				columnName := strings.TrimSpace(cell)
				if columnName == "" || columnName == "None" {
					columnName = fmt.Sprintf("Column %s", indexToColumn(i))
				}
				fullColumnName := fmt.Sprintf("%s (Column %s)", columnName, indexToColumn(i))
				bestColumns = append(bestColumns, fullColumnName)
			}
		}
	}
	
	// Determine data start row (usually header row + 1, but skip empty rows)
	dataStartRow := bestHeaderRow + 1
	for dataStartRow < len(rows) && dataStartRow < bestHeaderRow + 10 {
		if len(rows[dataStartRow]) > 0 {
			hasNonEmptyCell := false
			for _, cell := range rows[dataStartRow] {
				if strings.TrimSpace(cell) != "" && strings.TrimSpace(cell) != "None" {
					hasNonEmptyCell = true
					break
				}
			}
			if hasNonEmptyCell {
				break
			}
		}
		dataStartRow++
	}
	
	return &HeaderDetectionResult{
		HeaderRow:    bestHeaderRow + 1, // Convert to 1-based indexing
		Columns:      bestColumns,
		HasData:      dataStartRow < len(rows),
		DataStartRow: dataStartRow + 1, // Convert to 1-based indexing
	}, nil
}

// Enhanced sheet columns function using header detection
func getSheetColumnsEnhanced(f *excelize.File, sheetName string) (*HeaderDetectionResult, error) {
	return detectHeaders(f, sheetName)
}
