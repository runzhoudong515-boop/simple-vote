const { contractAddress, chainId: configuredChainId } = document.getElementById("simple-vote").dataset;
const voteYes = document.getElementById("vote-yes");
const voteNo = document.getElementById("vote-no");
const viewResults = document.getElementById("view-results");
const yesCount = document.getElementById("yes-count");
const noCount = document.getElementById("no-count");
const voteStatus = document.getElementById("vote-status");
const chainId = Number(configuredChainId);

const voteABI = [
    { type: "function", name: "voteYes", inputs: [], outputs: [], stateMutability: "nonpayable" },
    { type: "function", name: "voteNo", inputs: [], outputs: [], stateMutability: "nonpayable" },
    {
        type: "function", name: "result", inputs: [], stateMutability: "view",
        outputs: [{ name: "", type: "uint256" }, { name: "", type: "uint256" }],
    },
];

function setBusy(busy) {
    voteYes.disabled = busy;
    voteNo.disabled = busy;
    viewResults.disabled = busy;
}

function setUpVoting(web3) {
    const contract = new web3.eth.Contract(voteABI, contractAddress);

    async function checkDeployment() {
        if (await web3.eth.getChainId() !== chainId) {
            throw new Error(`Switch your wallet to chain ${chainId} and try again.`);
        }
        if (await web3.eth.getCode(contractAddress) === "0x") {
            throw new Error("The configured voting contract has no code on this network.");
        }
    }

    async function updateResults() {
        const votes = await contract.methods.result().call();
        noCount.textContent = votes[0];
        yesCount.textContent = votes[1];
    }

    async function castVote(method) {
        setBusy(true);
        voteStatus.textContent = "Confirm the vote in your wallet.";
        let transactionHash;
        try {
            await checkDeployment();
            const [account] = await web3.eth.requestAccounts();
            if (!account) throw new Error("Select an account in your wallet.");
            const vote = contract.methods[method]();
            const gas = await vote.estimateGas({ from: account });
            if (await web3.eth.getChainId() !== chainId) {
                throw new Error(`Switch your wallet to chain ${chainId} and try again.`);
            }
            await vote.send({ from: account, chainId, gas }).once("transactionHash", (hash) => {
                transactionHash = hash;
                voteStatus.textContent = "Vote submitted. Waiting for confirmation.";
            });
            voteStatus.textContent = "Vote confirmed. Select View Results to refresh the totals.";
        } catch (error) {
            if (transactionHash) {
                voteStatus.textContent = `Vote failed or could not be confirmed. Check transaction ${transactionHash} in your wallet before retrying.`;
            } else if (error.code === 4001) {
                voteStatus.textContent = "Wallet request cancelled.";
            } else {
                voteStatus.textContent = error.message;
            }
        } finally {
            setBusy(false);
        }
    }

    voteYes.addEventListener("click", () => castVote("voteYes"));
    voteNo.addEventListener("click", () => castVote("voteNo"));
    viewResults.addEventListener("click", async () => {
        setBusy(true);
        voteStatus.textContent = "Loading vote totals.";
        try {
            await checkDeployment();
            await updateResults();
            voteStatus.textContent = "Vote totals updated.";
        } catch (error) {
            voteStatus.textContent = error.message;
        } finally {
            setBusy(false);
        }
    });
    setBusy(false);
}

if (!contractAddress) {
    voteStatus.textContent = "Configure the voting contract address to enable voting.";
} else if (typeof Web3 === "undefined") {
    voteStatus.textContent = "Web3 failed to load. Reload the page to try again.";
} else if (!Web3.utils.isAddress(contractAddress) || !/^\d+$/.test(configuredChainId)
    || !Number.isSafeInteger(chainId) || chainId <= 0) {
    voteStatus.textContent = "The voting contract requires a valid address and decimal chain ID.";
} else if (!Web3.givenProvider) {
    voteStatus.textContent = "Open this page in a browser with an Ethereum wallet.";
} else {
    setUpVoting(new Web3(Web3.givenProvider));
}
