FROM python:3.11-slim
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu && pip install --no-cache-dir jupyterlab psutil matplotlib numpy
WORKDIR /lab
CMD ["jupyter","lab","--ip=0.0.0.0","--no-browser","--port=8888"]
