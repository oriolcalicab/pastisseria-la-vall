Feature: Orders of the customer

  Scenario: The customer sees their orders
    Given a customer with two orders
    When the customer asks for the orders
    Then the backend returns the two orders
    And the newest order is the first one

  Scenario: The customer only sees their own orders
    Given a customer and an order of another customer
    When the customer asks for the orders
    Then the order of the other customer is not returned

  Scenario: The customer opens an order of another customer
    Given an order of another customer
    When the customer asks for that order
    Then the backend responds 404

  Scenario: Visitor without session
    Given a visitor without session
    When the visitor asks for the orders
    Then the backend responds 401
    
    
  Scenario: The customer opens the page of their orders
    Given a customer with one order
    When the customer opens "Les meves comandes"
    Then the page shows the number, the date, the delivery date, the method, the total and the status

  Scenario: The customer has no orders yet
    Given a customer without orders
    When the customer opens "Les meves comandes"
    Then the page shows "Encara no has fet cap comanda."
    And there is a link to the products

  Scenario: The orders can not be loaded
    Given a backend that fails
    When the customer opens "Les meves comandes"
    Then the page shows an error
    And the customer can try again

  Scenario: Visitor without session opens the page
    Given a visitor without session
    When the visitor opens "/comandes"
    Then the visitor is sent to the login page

    
  Scenario: The customer opens an order from the list
    Given a customer on "Les meves comandes"
    When the customer clicks the number of an order
    Then the page of that order is shown

  Scenario: The order shows the prices that were paid
    Given an order with a product that cost 39,00 € per unit
    And the price of the product changed later
    When the customer opens the order
    Then the page shows "39,00 € / unitat"
    And the totals of the order do not change

  Scenario: Pickup order
    Given a pickup order
    When the customer opens the order
    Then the page shows the pickup point and its opening hours

  Scenario: Home delivery order
    Given a home delivery order
    When the customer opens the order
    Then the page shows the address and the shipping fee

  Scenario: The account pages follow the shop style
    Given a signed-in customer
    When the customer opens "El meu compte", "Les meves comandes" or an order
    Then the titles, the cards and the buttons use the colours and fonts of the shop
    And each order shows its status as a rounded label

  Scenario: From the confirmation to the orders
    Given a customer who has just confirmed an order
    When the confirmation is shown
    Then there are the buttons "Continua comprant" and "Les meves comandes"


  Scenario: The customer cancels a pending order
    Given a customer with a pending order
    When the customer opens the order and clicks "Cancel·la la comanda"
    And the customer confirms
    Then the order is cancelled and its status is "Cancel·lada"
    And the units go back to the stock
    And the delivery day has one more free place

  Scenario: The customer can not cancel an order that is being prepared
    Given an order that the bakery is preparing
    When the customer opens the order
    Then there is no button to cancel it
    And if the customer tries to cancel it from the API, the backend responds 409

  Scenario: The customer can not cancel the order of another customer
    Given an order of another customer
    When the customer tries to cancel it
    Then the backend responds 404 and nothing changes
