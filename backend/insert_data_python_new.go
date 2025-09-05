package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

func insertDataPythonNew(c *gin.Context) {
	var req InsertRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, ApiResponse{
			Success: false,
			Message: "Invalid request: " + err.Error(),
		})
		return
	}

	fmt.Printf("Processing insert request using Python: %+v\n", req)

	// Prepare Python command arguments for OPTIMIZED xlwings processor
	args := []string{
		"excel_processor_xlwings.py",
		"--source-file", filepath.Join("uploads", req.SourceFile),
		"--source-sheet", req.SourceSheet,
		"--source-compare-col", extractColumnLetter(req.SourceCompareColumn),
		"--source-data-col", extractColumnLetter(req.SourceDataColumn),
		"--source-start-row", fmt.Sprintf("%d", req.SourceStartRow),
		"--target-file", filepath.Join("uploads", req.TargetFile),
		"--target-sheet", req.TargetSheet,
		"--target-compare-col", extractColumnLetter(req.TargetCompareColumn),
		"--target-data-col", extractColumnLetter(req.TargetDataColumn),
		"--target-start-row", fmt.Sprintf("%d", req.TargetStartRow),
	}
	
	// Add optional secondary comparison columns if provided
	if req.SourceCompareColumn2 != "" {
		args = append(args, "--source-compare-col2", extractColumnLetter(req.SourceCompareColumn2))
	}
	if req.TargetCompareColumn2 != "" {
		args = append(args, "--target-compare-col2", extractColumnLetter(req.TargetCompareColumn2))
	}

	// Execute OPTIMIZED xlwings processor with timeout
	pythonCmd := "C:\\Users\\vietkey\\AppData\\Local\\Microsoft\\WindowsApps\\python.exe"
	cmdStr := pythonCmd + " " + strings.Join(args, " ")
	fmt.Printf("🚀 Executing OPTIMIZED xlwings processor: %s\n", cmdStr)
	fmt.Printf("⚡ Target: Fast & Accurate processing\n")
	
	ctx, cancel := context.WithTimeout(context.Background(), 300*time.Second) // 5 minutes timeout
	defer cancel()
	
	cmd := exec.CommandContext(ctx, pythonCmd, args...)
	cmd.Dir = "." // Current directory
	
	// Set environment variables for xlwings
	cmd.Env = append(os.Environ(), "PYTHONIOENCODING=utf-8")
	
	// Capture both stdout and stderr
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	
	// Run command
	err := cmd.Run()
	
	stdoutStr := stdout.String()
	stderrStr := stderr.String()
	
	if err != nil {
		fmt.Printf("Python script error: %v\n", err)
		fmt.Printf("Stdout: %s\n", stdoutStr)
		fmt.Printf("Stderr: %s\n", stderrStr)
		
		errorMsg := fmt.Sprintf("Python script failed: %v", err)
		if stderrStr != "" {
			errorMsg += "\nError details: " + stderrStr
		}
		
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: errorMsg,
		})
		return
	}

	fmt.Printf("Python script output:\n%s\n", stdoutStr)

	// Parse the JSON result from Python script output with new markers
	lines := strings.Split(stdoutStr, "\n")
	var resultLines []string
	var inResult bool
	
	// Look for JSON block between NEW markers
	for _, line := range lines {
		line = strings.TrimSpace(line)
		if line == "=== FINAL RESULT ===" {
			inResult = true
			continue
		}
		if line == "=== END RESULT ===" {
			inResult = false
			break
		}
		if inResult && line != "" {
			resultLines = append(resultLines, line)
		}
	}
	
	fmt.Printf("📊 Found %d result lines between markers\n", len(resultLines))
	if len(resultLines) == 0 {
		fmt.Printf("❌ No result lines found, checking fallback method...\n")
		// Fallback: look for any JSON-like content
		for i := len(lines) - 1; i >= 0; i-- {
			line := strings.TrimSpace(lines[i])
			if strings.HasPrefix(line, "{") && strings.HasSuffix(line, "}") {
				resultLines = []string{line}
				fmt.Printf("📋 Found fallback JSON: %s\n", line[:50] + "...")
				break
			}
		}
	}
	
	if len(resultLines) == 0 {
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "No valid result from Python script. Check Python output above.",
		})
		return
	}
	
	// Join result lines properly for JSON parsing
	resultJson := strings.Join(resultLines, "")
	fmt.Printf("📊 Parsing JSON result (%d chars)...\n", len(resultJson))

	// Parse JSON result
	var result map[string]interface{}
	if err := json.Unmarshal([]byte(resultJson), &result); err != nil {
		fmt.Printf("❌ Failed to parse Python result: %v\n", err)
		fmt.Printf("📄 Result JSON: %s\n", resultJson)
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: "Failed to parse Python script result: " + err.Error() + "\nJSON: " + resultJson[:200],
		})
		return
	}

	// Check if Python script was successful (check both 'status' and 'success' fields)
	isSuccess := false
	if status, ok := result["status"].(string); ok && status == "success" {
		isSuccess = true
	} else if success, ok := result["success"].(bool); ok && success {
		isSuccess = true
	}
	
	if !isSuccess {
		errorMsg := "Python script reported failure"
		if msg, exists := result["message"].(string); exists {
			errorMsg = msg
		} else if msg, exists := result["error"].(string); exists {
			errorMsg = msg
		}
		c.JSON(http.StatusInternalServerError, ApiResponse{
			Success: false,
			Message: errorMsg,
		})
		return
	}

	// Return success response
	fmt.Printf("✅ ULTRA-FAST processing completed successfully!\n")
	c.JSON(http.StatusOK, ApiResponse{
		Success: true,
		Message: "Successfully processed data using ULTRA-FAST processor",
		Data:    result,
	})
}
