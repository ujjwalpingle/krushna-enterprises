import tkinter as tk
from tkinter import ttk, messagebox, filedialog
import os
from quotation_generator import SolarQuotation
from config import *

class QuotationGeneratorApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Solar Quotation Generator - Krishna Enterprises")
        self.root.geometry("900x750")
        self.root.resizable(True, True)
        
        # Configure styles
        style = ttk.Style()
        style.theme_use('clam')
        
        # Configure custom colors
        style.configure('Title.TLabel', font=('Arial', 18, 'bold'), foreground='#2c5aa0')
        style.configure('Header.TLabel', font=('Arial', 12, 'bold'), foreground='#2c5aa0')
        style.configure('TButton', padding=6, relief="flat", background='#4a90e2')
        style.map('TButton', background=[('active', '#357abd')])
        
        # Create main frame
        main_frame = ttk.Frame(root, padding="15")
        main_frame.grid(row=0, column=0, sticky=(tk.W, tk.E, tk.N, tk.S))
        
        # Configure grid weights
        root.columnconfigure(0, weight=1)
        root.rowconfigure(0, weight=1)
        main_frame.columnconfigure(1, weight=1)