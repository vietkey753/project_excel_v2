#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Debug script to check data in Excel files
"""
import sys
from openpyxl import load_workbook
from openpyxl.utils import column_index_from_string

# Configure encoding
if sys.platform == "win32":
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

def debug_excel_data():
    try:
        # Check source file
        print("=== SOURCE FILE DEBUG ===")
        source_file = "uploads/Copy of TTKD HÀ NỘI_2025.xlsx"
        source_sheet = "Tổng hợp thông tin NLĐ "
        
        source_wb = load_workbook(source_file, read_only=True, data_only=True)
        source_ws = source_wb[source_sheet]
        
        print("Source file sheets:", source_wb.sheetnames)
        print(f"Source sheet: '{source_sheet}'")
        print(f"Source max row: {source_ws.max_row}, max column: {source_ws.max_column}")
        
        # Show first few rows from source
        print("\nFirst 10 rows from source (A and C columns):")
        for row_num in range(1, 15):
            try:
                cell_a = source_ws.cell(row=row_num, column=1)  # Column A
                cell_c = source_ws.cell(row=row_num, column=3)  # Column C
                print(f"Row {row_num}: A='{cell_a.value}' | C='{cell_c.value}'")
            except Exception as e:
                print(f"Row {row_num}: Error - {e}")
        
        source_wb.close()
        
        print("\n=== TARGET FILE DEBUG ===")
        target_file = "uploads/1045+1046. Thu lao LDTL 072025.xlsx"
        target_sheet = "Chi phi"
        
        target_wb = load_workbook(target_file, keep_links=False, data_only=True)
        target_ws = target_wb[target_sheet]
        
        print("Target file sheets:", target_wb.sheetnames)
        print(f"Target sheet: '{target_sheet}'")
        print(f"Target max row: {target_ws.max_row}, max column: {target_ws.max_column}")
        
        # Show first few rows from target
        print("\nFirst 15 rows from target (B and K columns, starting from row 11):")
        for row_num in range(8, 25):
            try:
                cell_b = target_ws.cell(row=row_num, column=2)  # Column B
                cell_k = target_ws.cell(row=row_num, column=11)  # Column K
                print(f"Row {row_num}: B='{cell_b.value}' | K='{cell_k.value}'")
            except Exception as e:
                print(f"Row {row_num}: Error - {e}")
        
        # Also check the referenced sheet "Bang tinh luong NLD"
        if "Bang tinh luong NLD" in target_wb.sheetnames:
            print("\n=== REFERENCED SHEET DEBUG ===")
            ref_ws = target_wb["Bang tinh luong NLD"]
            print(f"Referenced sheet max row: {ref_ws.max_row}, max column: {ref_ws.max_column}")
            
            print("\nFirst 15 rows from referenced sheet (B column):")
            for row_num in range(8, 25):
                try:
                    cell_b = ref_ws.cell(row=row_num, column=2)  # Column B
                    print(f"Row {row_num}: B='{cell_b.value}'")
                except Exception as e:
                    print(f"Row {row_num}: Error - {e}")
        
        target_wb.close()
        
    except Exception as e:
        print(f"Debug error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    debug_excel_data()
