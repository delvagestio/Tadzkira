use std::io::{self, Write};
use tadzkira_api::auth::hash_password_argon2id;

fn main() {
    print!("Masukkan kata sandi admin baru (tidak disimpan di kode): ");
    io::stdout().flush().expect("flush stdout");

    let mut input = String::new();
    io::stdin().read_line(&mut input).expect("read stdin");
    let password = input.trim();

    if password.len() < 10 {
        eprintln!("Kata sandi minimal 10 karakter demi keamanan homeserver.");
        std::process::exit(1);
    }

    match hash_password_argon2id(password) {
        Ok(hash) => {
            println!("\nSalin nilai berikut ke ADMIN_PASSWORD_HASH di file .env lokal Anda:\n{hash}");
        }
        Err(err) => {
            eprintln!("Gagal membuat hash: {err}");
            std::process::exit(1);
        }
    }
}
