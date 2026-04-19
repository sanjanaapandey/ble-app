import can  
import struct
import threading
import tkinter as tk
from tkinter import ttk

# --- CAN Setup ---
can_interface = 'PCAN_USBBUS1'
bus = None
can_thread = None
can_active = False

# --- Global Data ---
cell_voltages = [0] * 16
min_max_cell = [0] * 4
temp_info = [0] * 4
power_info = [0] * 4
afe_status_info = [0] * 4  # [0]=fetCtrl, [1]=status1

# Bit labels for STATUS1 (MSB to LSB)
status_flags = [
    "cadc_trigger_flag",     # bit 0
    "cc_overflow_flag",      # bit 1
    "spi_crc_err_flag",      # bit 2
    "porn_flag",             # bit 3
    "iotp_flag",             # bit 4
    "cb_timeout_flag",       # bit 5
    "loadoff_flag",          # bit 6
    "loadon_flag",           # bit 7
    "chgrin_flag",           # bit 8
    "spiwdt_flag",           # bit 9
    "trigger_scan_flag",     # bit 10
    "ovp_flag",              # bit 11
    "cocp_flag",             # bit 12
    "doc1p_flag",            # bit 13
    "doc2p_flag",            # bit 14
    "scp_flag"               # bit 15
]

# --- Helper ---
def bytes_to_u16_list(data):
    return list(struct.unpack('<4H', data))

def bytes_to_i16_list(data):
    return list(struct.unpack('<4h', data))  # signed 16-bit

# --- GUI Setup ---
root = tk.Tk()
root.title("Smart BMS CAN Monitor")
root.geometry("1200x1000")
root.configure(bg="#1e1e1e")

style = ttk.Style()
style.theme_use("clam")
style.configure("TLabel", font=("Segoe UI", 11, "bold"), background="#1e1e1e", foreground="white")
style.configure("Header.TLabel", font=("Segoe UI", 13, "bold"), background="#1e1e1e", foreground="lightblue")
style.configure("TLabelframe", background="#1e1e1e", foreground="white")
style.configure("TLabelframe.Label", font=("Segoe UI", 12, "bold"), background="#1e1e1e", foreground="cyan")
style.configure("green.Horizontal.TProgressbar", troughcolor='#3e3e3e', background='lime green')

# --- Connect/Disconnect Buttons ---
frame_buttons = tk.Frame(root, bg="#1e1e1e")
frame_buttons.pack(pady=5)

def connect_can():
    global bus, can_thread, can_active
    if bus is None:
        bus = can.interface.Bus(channel=can_interface, interface='pcan', bitrate=250000)
        can_active = True
        can_thread = threading.Thread(target=can_receiver, daemon=True)
        can_thread.start()

def disconnect_can():
    global can_active, bus
    can_active = False
    if bus:
        bus.shutdown()
        bus = None

tk.Button(frame_buttons, text="Connect", command=connect_can, bg="green", fg="white", font=("Segoe UI", 11, "bold")).pack(side="left", padx=20)
tk.Button(frame_buttons, text="Disconnect", command=disconnect_can, bg="red", fg="white", font=("Segoe UI", 11, "bold")).pack(side="left", padx=20)

# --- Frames ---
def create_section(title, master=None):
    frame = ttk.LabelFrame(master or root, text=title)
    return frame

frame_top = tk.Frame(root, bg="#1e1e1e")
frame_top.pack(fill="x")

frame_left = tk.Frame(frame_top, bg="#1e1e1e")
frame_left.grid(row=0, column=0, padx=10, pady=5, sticky="n")

frame_cell = create_section("Cell Voltages (mV)", frame_left)
frame_cell.grid(row=1, column=0, padx=10, pady=5, sticky="n")

cell_labels = []
cell_bars = []
for i in range(16):
    lbl = ttk.Label(frame_cell, text=f"Cell {i+1}: ----")
    lbl.grid(row=i, column=0, padx=10, pady=2, sticky="w")
    bar = ttk.Progressbar(frame_cell, length=200, maximum=5000, style="green.Horizontal.TProgressbar")
    bar.grid(row=i, column=1, padx=5, pady=2)
    cell_labels.append(lbl)
    cell_bars.append(bar)

frame_right = tk.Frame(frame_top, bg="#1e1e1e")
frame_right.grid(row=0, column=1, padx=10, pady=5, sticky="n")

frame_fet_status = create_section("FET Control & STATUS1", frame_right)
frame_fet_status.grid(row=0, column=0, padx=10, pady=5, sticky="n")

fet_label = ttk.Label(frame_fet_status, text="FETCTRL: ----")
fet_label.pack(anchor="w", padx=10, pady=5)

status_labels = []
status_grid = tk.Frame(frame_fet_status, bg="#1e1e1e")
status_grid.pack(padx=10, pady=5)
for i, name in enumerate(status_flags):
    lbl = tk.Label(status_grid, text=f"{name}", width=22, anchor="w", fg="white", bg="#444444", font=("Segoe UI", 10, "bold"))
    lbl.grid(row=i//2, column=i%2, padx=10, pady=3, sticky="w")
    status_labels.append(lbl)

frame_temp_power = tk.Frame(frame_right, bg="#1e1e1e")
frame_temp_power.grid(row=1, column=0, sticky="n")

frame_temp = create_section("NTC Temperatures (°C)", frame_temp_power)
frame_temp.grid(row=0, column=0, padx=10, pady=5, sticky="n")

temp_labels = [ttk.Label(frame_temp, text=f"NTC {i+1}: ----") for i in range(4)]
for lbl in temp_labels:
    lbl.pack(anchor="w", padx=10, pady=2)

frame_power = create_section("Power Information", frame_temp_power)
frame_power.grid(row=0, column=1, padx=10, pady=5, sticky="n")

power_labels = [
    ttk.Label(frame_power, text="Ext Temp: ---- °C"),
    ttk.Label(frame_power, text="Int Temp: ---- °C"),
    ttk.Label(frame_power, text="Current: ---- mA"),
    ttk.Label(frame_power, text="Vbat: ---- mV")
]
for lbl in power_labels:
    lbl.pack(anchor="w", padx=10, pady=2)

frame_minmax = create_section("Min/Max Cell Info")
frame_minmax.pack(fill="x", padx=10, pady=5)
minmax_label = ttk.Label(frame_minmax, text="---")
minmax_label.pack(anchor="w", padx=10)

# --- CAN Receiver Thread ---
def can_receiver():
    global can_active
    while can_active:
        msg = bus.recv(1.0)
        if msg is None:
            continue
        if msg.arbitration_id == 0x110:
            cell_voltages[0:4] = bytes_to_u16_list(msg.data)
        elif msg.arbitration_id == 0x111:
            cell_voltages[4:8] = bytes_to_u16_list(msg.data)
        elif msg.arbitration_id == 0x112:
            cell_voltages[8:12] = bytes_to_u16_list(msg.data)
        elif msg.arbitration_id == 0x113:
            cell_voltages[12:16] = bytes_to_u16_list(msg.data)
        elif msg.arbitration_id == 0x114:
            min_max_cell[:] = bytes_to_u16_list(msg.data)
        elif msg.arbitration_id == 0x115:
            temp_info[:] = bytes_to_u16_list(msg.data)
        elif msg.arbitration_id == 0x116:
            if len(msg.data) == 8:
                power_info[:] = bytes_to_i16_list(msg.data)
        elif msg.arbitration_id == 0x117:
            afe_status_info[:] = list(struct.unpack('<4H', msg.data))
        root.after(10, update_gui)

# --- GUI Update ---
def update_gui():
    for i in range(16):
        cell_labels[i].config(text=f"Cell {i+1}: {cell_voltages[i]} mV")
        cell_bars[i]['value'] = cell_voltages[i]

    minmax_label.config(text=f"Max: {min_max_cell[0]} mV (#{min_max_cell[2]}) | Min: {min_max_cell[1]} mV (#{min_max_cell[3]})")

    for i in range(4):
        temp_labels[i].config(text=f"NTC {i+1}: {temp_info[i]} °C")

    power_labels[0].config(text=f"Ext Temp: {power_info[0]} °C")
    power_labels[1].config(text=f"Int Temp: {power_info[1]} °C")
    power_labels[2].config(text=f"Current: {power_info[2]} mA")
    power_labels[3].config(text=f"Vbat: {power_info[3]} mV")

    fet = afe_status_info[0]
    chg = fet & 0x01
    dsg = fet & 0x02
    if chg and dsg:
        state = "CHG+DSG ON"
    elif chg:
        state = "CHG ONLY"
    elif dsg:
        state = "DSG ONLY"
    else:
        state = "ALL OFF"
    fet_label.config(text=f"FETCTRL: 0x{fet:04X} => {state}")

    status1 = afe_status_info[1]
    for bit in range(16):
        active = bool(status1 & (1 << bit))
        lbl = status_labels[15 - bit]
        lbl.config(bg="lime green" if active else "#681392")

root.mainloop()
