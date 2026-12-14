fn main() {
    println!("cargo:rerun-if-changed=assets/icon.ico");
    println!("cargo:rerun-if-changed=app.manifest");
    println!("cargo:rerun-if-changed=ui/index.html");
    println!("cargo:rerun-if-changed=ui/styles.css");
    println!("cargo:rerun-if-changed=ui/app.js");

    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        let mut res = winres::WindowsResource::new();
        res.set_icon("assets/icon.ico");
        res.set("ProductName", "Vice Ports");
        res.set("FileDescription", "Vice Ports — GTA VI PC Port Launcher");
        res.set("CompanyName", "GonzaCass");
        res.set("OriginalFilename", "Vice Ports.exe");
        res.set("InternalName", "Vice Ports");
        res.set_manifest_file("app.manifest");
        if let Err(e) = res.compile() {
            panic!("Failed to compile Windows resources: {}", e);
        }
    }
}
