#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Debug script to analyze Excel file structure
"""
import sys
from openpyxl import load_workbook

# Configure encoding
if sys.platform == "win32":
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

def analyze_excel_file(filename):
    try:
        print(f"=== ANALYZING FILE: {filename} ===")
        
        wb = load_workbook(filename, data_only=True)
        
        print("Available sheets:", wb.sheetnames)
        
        for sheet_name in wb.sheetnames:
            print(f"\n=== SHEET: '{sheet_name}' ===")
            ws = wb.worksheets[wb.sheetnames.index(sheet_name)]
            
            print(f"Max row: {ws.max_row}, Max column: {ws.max_column}")
            
            # Show first 10 rows and columns
            print("\nFirst 10 rows and 10 columns:")
            for row_idx in range(1, min(11, ws.max_row + 1)):
                row_data = []
                for col_idx in range(1, min(11, ws.max_column + 1)):
                    cell = ws.cell(row=row_idx, column=col_idx)
                    value = str(cell.value) if cell.value is not None else "None"
                    # Truncate long values
                    if len(value) > 20:
                        value = value[:17] + "..."
                    row_data.append(f"{value:20}")
                print(f"Row {row_idx:2}: {' | '.join(row_data)}")
            
            print(f"\nColumn headers (Row 1):")
            for col_idx in range(1, min(21, ws.max_column + 1)):  # Show up to 20 columns
                cell = ws.cell(row=1, column=col_idx)
                value = str(cell.value) if cell.value is not None else "None"
                from openpyxl.utils import get_column_letter
                col_letter = get_column_letter(col_idx)
                print(f"Column {col_letter} (#{col_idx}): '{value}'")
        
        wb.close()
        
    except Exception as e:
        print(f"Error analyzing file: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    if len(sys.argv) > 1:
        filename = sys.argv[1]
    else:
        filename = "uploads/Copy of DANH_SACH_THAM_GIA_BHBB_2025080742726.xlsx"
    
    analyze_excel_file(filename)
