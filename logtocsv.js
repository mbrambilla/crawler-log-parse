const elemInput = document.getElementById('logFile');
const elemOutput = document.getElementById('outputCsv');
const elemCopy = document.getElementById('copyCsv');
const elemDownload = document.getElementById('downloadCsv');

function splitLines(fileData) {
    return fileData.match(/[^\r\n||\n]+/g);
}

function resetPage() {
    // elemInput.value = null;
    elemOutput.innerText = '';
    elemCopy.setAttribute('disabled', '');
    elemDownload.setAttribute('disabled', '');
}

function readLog() {
    resetPage();
    const file = elemInput.files[0]; // Get the first file
    if (!file) { return; }
    const reader = new FileReader();

    // Handle read and error events
    reader.addEventListener("load", function () {
        processLog(reader.result);
    });
    reader.addEventListener("error", function () {
        console.log('Error reading file');
    });

    // Start reading the file
    reader.readAsText(file);
}

function processLog(data) {
    const lineData = splitLines(data);

    let page = null;
    let linkUrl = null;
    let linkText = null;
    let errorCode = null;
    let slot = 0;
    let endEntry = false;

    function resetLine() {
        //page = null;
        linkUrl = null;
        linkText = null;
        errorCode = null;
        slot = 0;
        endEntry = false;
    }

    csvHeader();

    for (let line of lineData) {
        line = line.trim();
        if (line === '') { continue; }

        if (line.startsWith('Scanned')) {
            break;
        }
        if (line.startsWith('Errors on page:')) {
            page = line.replace('Errors on page: ', '');
            resetLine();
            continue;
        }
        if (page !== null && slot < 3) {
            if (slot === 0) {
                linkUrl = line;
            }
            if (slot === 1) {
                if (line.startsWith('Link text:')) {
                    line = line.replace('Link text: ', '');
                    line = line.replace(/external.*.{1}$/, '');
                    linkText = line;
                } else {
                    linkText = '';
                    line = line.replace('Error code ', '');
                    errorCode = line;
                    endEntry = true;
                }
            }
            if (!endEntry && slot === 2) {
                line = line.replace('Error code ', '');
                errorCode = line;
                endEntry = true;
            }
        }

        slot++;

        if (page !== null && endEntry) {
            csvAppendLine(page, linkUrl, errorCode, linkText);
            resetLine();
        }
    }

    elemCopy.removeAttribute('disabled');
    elemDownload.removeAttribute('disabled');
}

function fixQuotes(str) {
    // for a string, if it contains a comma, and is not wrapped in quotes, wrap string in quotes
    if (str.includes(',')) {
        if (!str.startsWith('"')) {
            str = `"${str}`;
        }
        if (!str.endsWith('"')) {
            str = `${str}"`;
        }
    }
    // Fix mismatched quotes
    if (str.startsWith('"') && !str.endsWith('"')) {
        str = `${str}"`;
    }
    if (!str.startsWith('"') && str.endsWith('"')) {
        str = `"${str}`;
    }
    return str;
}

function csvAppendLine(page, linkUrl, errorCode, linkText) {
    page = fixQuotes(page)
    linkUrl = fixQuotes(linkUrl);
    errorCode = fixQuotes(errorCode);
    linkText = fixQuotes(linkText);

    const lineOutput = `${page},${linkUrl},${errorCode},${linkText},,,`;
    elemOutput.innerText += `${lineOutput}\n`;
}

function csvHeader() {
    const lineOutput = 'Page,Link URL,Error code,Link text,Checked by,New link,Note';
    elemOutput.innerText += `${lineOutput}\n`;
}

function getOutputCsv() {
    return elemOutput.innerText || elemOutput.textContent;
}

function downloadCsv() {
    const text = getOutputCsv();
    const blob = new Blob([text], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'log.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url); // Clean up the object URL
}

async function copyCsv() {
    const text = getOutputCsv();
    try {
        await navigator.clipboard.writeText(text);
        // console.log('Content copied to clipboard');
    } catch (err) {
        console.error('Failed to copy: ', err);
    }
}
