fn main() {
    // Deliberately print status only: native observations are not test logs.
    for check in haven_native::defense::assess() {
        println!("{}: {} ({})", check.id, check.status, check.result);
    }
}
