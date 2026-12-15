const allowance =
    document.getElementById("allowance")
    ;
const expenses =
    document.querySelectorAll(
        'input[name^="amount"]'
    );

const totalExpenses =
    document.querySelector(

        'input[name="total_expenses"]'
    );

const savings =
    document.getElementById("savings");

function calculateBudget() {
    let total = 0;
    expenses.forEach(function (input) {
        total += Number(input.value)
            || 0;
    });

    totalExpenses.value = total;

    const allowanceAmount =
        Number(allowance.value) || 0;

    savings.value = allowanceAmount
        - total;
}

allowance.addEventListener("input",
    calculateBudget);

expenses.forEach(function (input) {
    input.addEventListener("input",
        calculateBudget);
});

document.querySelector("form").addEv
entListener("reset", function () {
    setTimeout(calculateBudget, 0);
});