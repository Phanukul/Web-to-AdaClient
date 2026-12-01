#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use serde_json::{json, Value};
#[cfg(windows)]
use std::os::windows::process::CommandExt;
use std::{
    fs,
    io::{Read, Write},
    net::{SocketAddr, TcpStream},
    path::PathBuf,
    process::{Child, Command, Stdio},
    sync::Mutex,
    time::Duration,
};
struct GatewayRuntime {
    child: Mutex<Child>,
    port: u16,
    token: String,
}
impl Drop for GatewayRuntime {
    fn drop(&mut self) {
        if let Ok(child) = self.child.get_mut() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}
fn root() -> PathBuf {
    let exe = std::env::current_exe().unwrap();
    let beside = exe.parent().unwrap().to_path_buf();
    if beside.join("hardware-config.json").exists() {
        beside
    } else {
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..")
    }
}
impl GatewayRuntime {
    fn start() -> Result<Self, String> {
        let root = root();
        let config_path = root.join("hardware-config.json");
        let text = fs::read_to_string(&config_path).map_err(|e| e.to_string())?;
        let config: Value =
            serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|e| e.to_string())?;
        let port = config["Gateway"]["Port"]
            .as_u64()
            .filter(|v| *v > 0 && *v <= 65535)
            .ok_or("Invalid Gateway.Port")? as u16;
        let token = config["Gateway"]["Token"]
            .as_str()
            .filter(|v| v.len() >= 32 && v.bytes().all(|c| c.is_ascii_hexdigit()))
            .ok_or("Invalid Gateway.Token")?
            .to_owned();
        if TcpStream::connect_timeout(
            &SocketAddr::from(([127, 0, 0, 1], port)),
            Duration::from_millis(300),
        )
        .is_ok()
        {
            return Err(format!(
                "Gateway port {port} is already in use. Close the previous workshop first."
            ));
        }
        let node = root.join("runtime/node.exe");
        let mut command = Command::new(if node.exists() {
            node
        } else {
            PathBuf::from("node")
        });
        let data = PathBuf::from(
            std::env::var_os("LOCALAPPDATA").unwrap_or_else(|| root.as_os_str().to_owned()),
        )
        .join("Pos6HardwareWorkshop");
        fs::create_dir_all(&data).map_err(|e| e.to_string())?;
        let output = fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(data.join("runtime.log"))
            .map_err(|e| e.to_string())?;
        command
            .arg(root.join("ada-gateway/dist/main.runtime.cjs"))
            .current_dir(&root)
            .env("WORKSHOP_CONFIG", config_path)
            .env("WORKSHOP_ROOT", &root)
            .env("WORKSHOP_DATA", data)
            .stdin(Stdio::null())
            .stdout(Stdio::from(output.try_clone().map_err(|e| e.to_string())?))
            .stderr(Stdio::from(output));
        #[cfg(windows)]
        command.creation_flags(0x08000000);
        let child = command
            .spawn()
            .map_err(|e| format!("Cannot start Gateway: {e}"))?;
        Ok(Self {
            child: Mutex::new(child),
            port,
            token,
        })
    }
}
#[tauri::command]
async fn hardware_command(
    action: String,
    request_id: String,
    receipt: Option<Value>,
    state: tauri::State<'_, GatewayRuntime>,
) -> Result<Value, String> {
    if !["open_drawer", "print_ej", "print_ej_web"].contains(&action.as_str()) {
        return Err("Unsupported action".into());
    }
    let port = state.port;
    let token = state.token.clone();
    tauri::async_runtime::spawn_blocking(move||{
        let address=SocketAddr::from(([127,0,0,1],port));
        let mut connection=None;
        for _ in 0..40 {if let Ok(socket)=TcpStream::connect_timeout(&address,Duration::from_millis(200)){connection=Some(socket);break;}std::thread::sleep(Duration::from_millis(250));}
        let mut socket=connection.ok_or("Gateway not ready. Check runtime.log")?;
        socket.set_read_timeout(Some(Duration::from_secs(165))).map_err(|e|e.to_string())?;
        socket.set_write_timeout(Some(Duration::from_secs(5))).map_err(|e|e.to_string())?;
        let (route, body) = if action == "print_ej_web" { ("/v1/pos/ej/print-from-web", json!({"receipt":receipt,"requestId":request_id}).to_string()) } else if action == "print_ej" { ("/v1/pos/ej/print", json!({"docNo":"EJ-WORKSHOP-0001","requestId":request_id}).to_string()) } else { ("/v1/hardware/command", json!({"action":action,"requestId":request_id}).to_string()) };
        if body.len() > 65536 { return Err("Web EJ request too large".into()); }
        let request=format!("POST {route} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nAuthorization: Bearer {token}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",body.len());
        socket.write_all(request.as_bytes()).map_err(|e|e.to_string())?;
        let mut response=String::new();socket.take(65536).read_to_string(&mut response).map_err(|e|e.to_string())?;
        let (_,body)=response.split_once("\r\n\r\n").ok_or("Invalid Gateway response")?;
        serde_json::from_str(body).map_err(|e|format!("Gateway response invalid: {e}"))
    }).await.map_err(|e|e.to_string())?
}
fn main() {
    let runtime = GatewayRuntime::start().expect("Unable to start POS6 workshop services");
    tauri::Builder::default()
        .manage(runtime)
        .invoke_handler(tauri::generate_handler![hardware_command])
        .run(tauri::generate_context!())
        .expect("Unable to start workshop");
}
