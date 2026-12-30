"""Shows the SecondLook prototype, which lives in the prototype folder, as a full-screen Streamlit app."""
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(page_title="SecondLook invoice checker", page_icon="🧾", layout="wide")

# Give the prototype the whole window. It scrolls inside its own frame.
st.markdown(
    """<style>
    header[data-testid="stHeader"], footer {display: none}
    .stMainBlockContainer, .block-container {padding: 0 !important; max-width: none !important}
    .stApp, .stMain {overflow: hidden}
    [data-testid="stVerticalBlock"] {gap: 0 !important}
    iframe {position: fixed; inset: 0; width: 100% !important; height: 100vh !important; height: 100dvh !important; border: 0}
    </style>""",
    unsafe_allow_html=True,
)

prototype = components.declare_component("secondlook", path=str(Path(__file__).parent / "prototype"))
prototype(key="secondlook")
