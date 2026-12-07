#blockchain application

from contextlib import closing
import os

from flask import Flask, redirect, render_template, request, url_for
import sqlite3
import datetime

app = Flask(__name__)

@app.route("/",methods=["GET","POST"])
def index():
    return(render_template("index.html"))

@app.route("/main", methods=["GET","POST"])
def main():
    name = request.form.get("q")
    if name is not None:
        t = datetime.datetime.now()
        with closing(sqlite3.connect("user.db")) as conn, conn:
            conn.execute("INSERT INTO user (name, timestamp) VALUES (?, ?)", (name, t))
    return render_template("main.html", logs_cleared=request.args.get("logs_cleared") == "1")

@app.route("/transferMoney", methods=["GET","POST"])
def transferMoney():
    return(render_template("transferMoney.html"))

@app.route("/storeMoney", methods=["GET","POST"])
def store():
    return(render_template("storeMoney.html"))

@app.route("/trackInvoice", methods=["GET","POST"])
def trackInvoice():
    return(render_template("trackInvoice.html"))

@app.get("/simpleVote")
def simple_vote():
    return render_template(
        "simpleVote.html",
        contract_address=os.getenv(
            "SIMPLE_VOTE_CONTRACT_ADDRESS", "0x4c61b5d9782fB26C38CC90388E8EF91187DBd589"
        ).strip(),
        chain_id=os.getenv("SIMPLE_VOTE_CHAIN_ID", "11155111").strip(),
    )

@app.route("/log", methods=["GET","POST"])
def log():
    conn = sqlite3.connect('user.db')
    c = conn.cursor()
    c.execute("select * from user")
    r=""
    for row in c:
        print(row)
        r = r+str(row)
    c.close()
    conn.close()
    return(render_template("log.html",r=r))

@app.post("/log/clear")
def clear_logs():
    with closing(sqlite3.connect("user.db")) as conn, conn:
        conn.execute("DELETE FROM user")
    return redirect(url_for("main", logs_cleared=1), code=303)

if __name__ == "__main__":
    app.run()


